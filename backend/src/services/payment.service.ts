import { prisma } from "../lib/prisma.js";
import {
  createSnapTransaction,
  expireTransaction,
  getTransactionStatus,
  isValidSignature,
  type MidtransStatus,
} from "../lib/midtrans.js";
import { AppError } from "../utils/AppError.js";
import { bookingEmailInclude, sendBookingConfirmation } from "./notification.service.js";

/**
 * Alur pembayaran Midtrans (Snap):
 * 1. User buat pesanan dengan paymentMethod PAYMENT_GATEWAY (status WAITING_PAYMENT).
 * 2. Di halaman pembayaran, user klik "Pay Now" → getPaymentToken() membuat Snap token
 *    (orderNumber dipakai sebagai order_id, kedaluwarsa sama dengan paymentDeadline).
 * 3. User bayar di popup Snap.
 * 4. Status disinkronkan lewat dua jalur (dua-duanya memanggil syncPaymentStatus):
 *    - webhook Midtrans → handleNotification()   (jalan di server yang bisa diakses publik)
 *    - frontend setelah popup ditutup → checkPaymentStatus()  (supaya tetap jalan di localhost)
 * 5. Lunas → PROCESSED + email konfirmasi (tanpa perlu konfirmasi tenant).
 *    Gagal/kedaluwarsa → CANCELLED oleh SYSTEM.
 */

const MIN_PAYMENT_MINUTES = 1;

function isPaid(status: MidtransStatus) {
  return (
    status.transaction_status === "settlement" ||
    (status.transaction_status === "capture" && status.fraud_status === "accept")
  );
}

function isFailed(status: MidtransStatus) {
  return ["deny", "cancel", "expire", "failure"].includes(status.transaction_status ?? "");
}

async function findUserGatewayTransaction(userId: number, id: number) {
  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
    include: { user: { select: { name: true, email: true } }, room: { select: { id: true, name: true } } },
  });
  if (!transaction) throw new AppError(404, "Pesanan tidak ditemukan");
  if (transaction.paymentMethod !== "PAYMENT_GATEWAY") {
    throw new AppError(400, "Pesanan ini dibayar dengan transfer manual");
  }
  return transaction;
}

// ── 2. Buat / ambil Snap token ─────────────────────────────────────────

export async function getPaymentToken(userId: number, id: number) {
  const transaction = await findUserGatewayTransaction(userId, id);

  if (transaction.status !== "WAITING_PAYMENT") {
    throw new AppError(400, "Pesanan ini sudah tidak menunggu pembayaran");
  }

  const now = new Date();
  const minutesLeft = Math.floor((transaction.paymentDeadline.getTime() - now.getTime()) / 60000);
  if (minutesLeft < MIN_PAYMENT_MINUTES) {
    throw new AppError(409, "Batas waktu pembayaran sudah habis");
  }

  // Token disimpan, jadi popup yang dibuka ulang memakai transaksi Midtrans yang sama
  if (transaction.midtransToken && transaction.midtransRedirectUrl) {
    return { token: transaction.midtransToken, redirectUrl: transaction.midtransRedirectUrl };
  }

  const nights = Math.round(
    (transaction.checkOut.getTime() - transaction.checkIn.getTime()) / (24 * 60 * 60 * 1000),
  );

  let snap;
  try {
    snap = await createSnapTransaction({
      transaction_details: {
        order_id: transaction.orderNumber,
        gross_amount: transaction.totalPrice,
      },
      item_details: [
        {
          id: `ROOM-${transaction.room.id}`,
          // Midtrans membatasi nama item maksimal 50 karakter
          name: `${transaction.room.name} (${nights} malam)`.slice(0, 50),
          price: transaction.totalPrice,
          quantity: 1,
        },
      ],
      customer_details: { first_name: transaction.user.name, email: transaction.user.email },
      // Kedaluwarsa di Midtrans = sisa waktu bayar di eNap, supaya tidak ada pembayaran setelah auto-cancel.
      // start_time sengaja tidak dikirim: Midtrans memakai jamnya sendiri sebagai waktu mulai,
      // jadi tetap benar walaupun jam laptop/server kita tidak tepat.
      expiry: { unit: "minute", duration: minutesLeft },
      callbacks: { finish: `${process.env.APP_URL}/transactions/${transaction.id}` },
    });
  } catch (err) {
    console.error("Gagal membuat Snap token:", err);
    throw new AppError(502, "Gagal menghubungi Midtrans, coba lagi sebentar lagi");
  }

  // midtransToken: null di where → kalau ada request lain yang lebih dulu menyimpan token, pakai punya dia
  const saved = await prisma.transaction.updateMany({
    where: { id, status: "WAITING_PAYMENT", midtransToken: null },
    data: { midtransToken: snap.token, midtransRedirectUrl: snap.redirect_url },
  });
  if (saved.count === 0) {
    const latest = await prisma.transaction.findUniqueOrThrow({ where: { id } });
    if (latest.status !== "WAITING_PAYMENT" || !latest.midtransToken || !latest.midtransRedirectUrl) {
      throw new AppError(409, "Status pesanan baru saja berubah, muat ulang halaman");
    }
    return { token: latest.midtransToken, redirectUrl: latest.midtransRedirectUrl };
  }

  return { token: snap.token, redirectUrl: snap.redirect_url };
}

// ── 4. Sinkronkan status dari Midtrans ke database ────────────────────

export async function syncPaymentStatus(orderNumber: string) {
  // Status selalu diambil langsung dari API Midtrans (sumber kebenaran),
  // bukan dari isi request, supaya tidak bisa dipalsukan.
  const status = await getTransactionStatus(orderNumber);
  if (!status) return { changed: false, reason: "belum ada pembayaran di Midtrans" };

  const transaction = await prisma.transaction.findUnique({
    where: { orderNumber },
    include: bookingEmailInclude,
  });
  if (!transaction) return { changed: false, reason: "pesanan tidak ditemukan" };

  if (Number(status.gross_amount) !== transaction.totalPrice) {
    console.error(
      `Midtrans ${orderNumber}: nominal tidak cocok (${status.gross_amount} vs ${transaction.totalPrice})`,
    );
    return { changed: false, reason: "nominal tidak cocok" };
  }

  if (isPaid(status)) {
    if (transaction.status === "CANCELLED") {
      // Seharusnya tidak terjadi karena expiry Midtrans = batas bayar. Kalau terjadi, perlu refund manual.
      console.error(`Midtrans ${orderNumber}: dibayar tapi pesanan sudah CANCELLED, perlu refund manual`);
      return { changed: false, reason: "pesanan sudah dibatalkan" };
    }

    const updated = await prisma.transaction.updateMany({
      where: { id: transaction.id, status: "WAITING_PAYMENT" },
      data: { status: "PROCESSED", confirmedAt: new Date() },
    });
    if (updated.count === 0) return { changed: false, reason: "sudah diproses" };

    // Gagal kirim email tidak membatalkan status lunas
    try {
      await sendBookingConfirmation(transaction);
    } catch (err) {
      console.error("Gagal kirim email konfirmasi (Midtrans):", err);
    }
    return { changed: true, status: "PROCESSED" as const };
  }

  if (isFailed(status)) {
    const updated = await prisma.transaction.updateMany({
      where: { id: transaction.id, status: "WAITING_PAYMENT" },
      data: { status: "CANCELLED", cancelledBy: "SYSTEM", cancelledAt: new Date() },
    });
    return updated.count > 0
      ? { changed: true, status: "CANCELLED" as const }
      : { changed: false, reason: "sudah diproses" };
  }

  // pending (mis. VA belum dibayar) → biarkan WAITING_PAYMENT
  return { changed: false, reason: status.transaction_status ?? "pending" };
}

/** Webhook: POST /api/payments/midtrans/notification */
export async function handleNotification(body: Record<string, string | undefined>) {
  if (!isValidSignature(body)) throw new AppError(403, "Signature Midtrans tidak valid");

  const orderId = body.order_id!;
  const exists = await prisma.transaction.findUnique({ where: { orderNumber: orderId } });
  // Tombol "Test notification" di dashboard Midtrans mengirim order_id acak → cukup diabaikan (200)
  if (!exists) return { changed: false, reason: "pesanan tidak ditemukan" };

  return syncPaymentStatus(orderId);
}

/** Dipanggil frontend setelah popup Snap ditutup / tombol "Check Payment Status" */
export async function checkPaymentStatus(userId: number, id: number) {
  const transaction = await findUserGatewayTransaction(userId, id);
  if (transaction.status !== "WAITING_PAYMENT" || !transaction.midtransToken) {
    return { status: transaction.status };
  }

  try {
    await syncPaymentStatus(transaction.orderNumber);
  } catch (err) {
    console.error("Gagal cek status Midtrans:", err);
    throw new AppError(502, "Gagal mengecek status pembayaran, coba lagi");
  }

  const latest = await prisma.transaction.findUniqueOrThrow({ where: { id } });
  return { status: latest.status };
}

/**
 * Dipanggil sebelum pesanan PAYMENT_GATEWAY dibatalkan user/tenant.
 * - Sudah lunas di Midtrans → status disinkronkan dan pembatalan ditolak.
 * - Masih pending (mis. VA sudah dibuat) → transaksi di Midtrans di-expire supaya tidak bisa dibayar lagi.
 */
export async function stopGatewayPayment(transaction: {
  orderNumber: string;
  paymentMethod: string;
  midtransToken: string | null;
}) {
  if (transaction.paymentMethod !== "PAYMENT_GATEWAY" || !transaction.midtransToken) return;

  let status: MidtransStatus | null;
  try {
    status = await getTransactionStatus(transaction.orderNumber);
  } catch (err) {
    console.error("Gagal cek status Midtrans sebelum membatalkan:", err);
    throw new AppError(502, "Gagal mengecek pembayaran di Midtrans, coba lagi");
  }
  if (!status) return; // user belum memilih metode bayar di Snap

  if (isPaid(status)) {
    await syncPaymentStatus(transaction.orderNumber);
    throw new AppError(409, "Pembayaran sudah diterima, pesanan tidak bisa dibatalkan");
  }

  if (status.transaction_status === "pending") {
    try {
      await expireTransaction(transaction.orderNumber);
    } catch (err) {
      console.error("Gagal expire transaksi Midtrans:", err);
      throw new AppError(502, "Gagal membatalkan pembayaran di Midtrans, coba lagi");
    }
  }
}
