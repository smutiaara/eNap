import type { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { toDateOnly } from "../utils/date.js";
import { expireOverdueTransactions, PAYMENT_WINDOW_MS } from "./transaction.service.js";
import { sendBookingConfirmation } from "./notification.service.js";
import { stopGatewayPayment } from "./payment.service.js";
import type { TenantListTransactionsInput } from "../validations/tenant-transaction.validation.js";

// Aturan utama: tenant hanya boleh melihat/mengubah pesanan di properti miliknya.
// Prisma menelusuri transaction -> room -> property lalu cek tenantId.
function ownedBy(tenantId: number): Prisma.TransactionWhereInput {
  return { room: { property: { tenantId } } };
}

// Pesanan milik tenant lain -> 404 (bukan 403), supaya keberadaannya tidak bisa ditebak.
async function findOwnedTransaction(tenantId: number, id: number) {
  await expireOverdueTransactions({ id });

  const transaction = await prisma.transaction.findFirst({
    where: { id, ...ownedBy(tenantId) },
    include: {
      user: { select: { id: true, name: true, email: true } },
      room: {
        select: {
          id: true,
          name: true,
          property: {
            select: {
              id: true,
              name: true,
              address: true,
              city: true,
              checkInInstructions: true,
              houseRules: true,
            },
          },
        },
      },
    },
  });
  if (!transaction) throw new AppError(404, "Pesanan tidak ditemukan");
  return transaction;
}

export async function listTenantTransactions(tenantId: number, query: TenantListTransactionsInput) {
  await expireOverdueTransactions(ownedBy(tenantId));

  const owned: Prisma.TransactionWhereInput = {
    room: { property: { tenantId, ...(query.propertyId ? { id: query.propertyId } : {}) } },
  };

  const where: Prisma.TransactionWhereInput = { ...owned };
  if (query.status) where.status = query.status;
  if (query.search) {
    where.OR = [
      { orderNumber: { contains: query.search, mode: "insensitive" } },
      { user: { name: { contains: query.search, mode: "insensitive" } } },
    ];
  }
  if (query.from) where.checkOut = { gt: toDateOnly(query.from) };
  if (query.to) where.checkIn = { lte: toDateOnly(query.to) };

  const [items, total, statusGroups, properties] = await Promise.all([
    prisma.transaction.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: {
        id: true,
        orderNumber: true,
        checkIn: true,
        checkOut: true,
        guests: true,
        totalPrice: true,
        status: true,
        paymentMethod: true,
        paymentDeadline: true,
        paymentProofUrl: true,
        proofUploadedAt: true,
        rejectionReason: true,
        rejectedAt: true,
        confirmedAt: true,
        cancelledBy: true,
        cancelledAt: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
        room: { select: { id: true, name: true, property: { select: { id: true, name: true } } } },
      },
    }),
    prisma.transaction.count({ where }),
    prisma.transaction.groupBy({ by: ["status"], where: owned, _count: { _all: true } }),
    prisma.property.findMany({
      where: { tenantId, deletedAt: null },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  const counts = { ALL: 0, WAITING_PAYMENT: 0, WAITING_CONFIRMATION: 0, PROCESSED: 0, CANCELLED: 0 };
  for (const group of statusGroups) {
    counts[group.status] = group._count._all;
    counts.ALL += group._count._all;
  }

  return {
    data: items,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
    counts,
    properties,
  };
}

export async function acceptPayment(tenantId: number, id: number) {
  const transaction = await findOwnedTransaction(tenantId, id);
  if (transaction.status !== "WAITING_CONFIRMATION") {
    throw new AppError(400, "Hanya pesanan yang menunggu konfirmasi yang bisa diterima");
  }

  // status ikut di where: kalau statusnya keburu berubah, count = 0 dan tidak saling timpa
  const updated = await prisma.transaction.updateMany({
    where: { id, status: "WAITING_CONFIRMATION" },
    data: { status: "PROCESSED", confirmedAt: new Date() },
  });
  if (updated.count === 0) {
    throw new AppError(409, "Status pesanan baru saja berubah, muat ulang halaman");
  }

  const result = await findOwnedTransaction(tenantId, id);

  // Di-await supaya tidak terputus di serverless Vercel, tapi gagal kirim email
  // tidak membatalkan konfirmasi (pembayaran sudah tercatat diterima).
  let emailSent = true;
  try {
    await sendBookingConfirmation(result);
  } catch (err) {
    emailSent = false;
    console.error("Gagal kirim email konfirmasi:", err);
  }

  return { data: result, emailSent };
}

export async function rejectPayment(tenantId: number, id: number, reason: string) {
  const transaction = await findOwnedTransaction(tenantId, id);
  if (transaction.status !== "WAITING_CONFIRMATION") {
    throw new AppError(400, "Hanya pesanan yang menunggu konfirmasi yang bisa ditolak");
  }

  // Bukti dikosongkan supaya user bisa upload ulang & masih bisa membatalkan,
  // dan batas bayar diberi 1 jam baru.
  const updated = await prisma.transaction.updateMany({
    where: { id, status: "WAITING_CONFIRMATION" },
    data: {
      status: "WAITING_PAYMENT",
      paymentProofUrl: null,
      proofUploadedAt: null,
      rejectionReason: reason,
      rejectedAt: new Date(),
      paymentDeadline: new Date(Date.now() + PAYMENT_WINDOW_MS),
    },
  });
  if (updated.count === 0) {
    throw new AppError(409, "Status pesanan baru saja berubah, muat ulang halaman");
  }

  return findOwnedTransaction(tenantId, id);
}

export async function cancelByTenant(tenantId: number, id: number) {
  const transaction = await findOwnedTransaction(tenantId, id);
  if (transaction.status === "CANCELLED") {
    throw new AppError(400, "Pesanan sudah dibatalkan");
  }
  if (transaction.status !== "WAITING_PAYMENT" || transaction.paymentProofUrl) {
    throw new AppError(400, "Pesanan hanya bisa dibatalkan sebelum user mengunggah bukti pembayaran");
  }

  // Midtrans: tolak kalau ternyata sudah lunas, expire kalau masih pending
  await stopGatewayPayment(transaction);

  const updated = await prisma.transaction.updateMany({
    where: { id, status: "WAITING_PAYMENT", paymentProofUrl: null },
    data: { status: "CANCELLED", cancelledBy: "TENANT", cancelledAt: new Date() },
  });
  if (updated.count === 0) {
    throw new AppError(409, "Status pesanan baru saja berubah, muat ulang halaman");
  }

  return findOwnedTransaction(tenantId, id);
}
