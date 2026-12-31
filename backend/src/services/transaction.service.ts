import { Prisma, type PeakSeasonRate } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { uploadImage } from "../lib/cloudinary.js";
import { AppError } from "../utils/AppError.js";
import { formatDateOnly, getNights, hasCheckedOut, toDateOnly, todayInJakarta } from "../utils/date.js";
import { stopGatewayPayment } from "./payment.service.js";
import type {
  CreateTransactionInput,
  ListTransactionsInput,
  QuoteInput,
} from "../validations/transaction.validation.js";

const MAX_NIGHTS = 30;
export const PAYMENT_WINDOW_MS = 60 * 60 * 1000;

type Db = Prisma.TransactionClient;

// Dipakai frontend untuk menampilkan tombol / form "Write a Review"
function canReview(item: { status: string; checkOut: Date; review: { id: number } | null }) {
  return item.status === "PROCESSED" && hasCheckedOut(item.checkOut) && !item.review;
}

function parseStay(input: QuoteInput) {
  const checkIn = toDateOnly(input.checkIn);
  const checkOut = toDateOnly(input.checkOut);

  if (formatDateOnly(checkIn) !== input.checkIn || formatDateOnly(checkOut) !== input.checkOut) {
    throw new AppError(400, "Tanggal tidak valid");
  }
  if (input.checkIn < todayInJakarta()) {
    throw new AppError(400, "Tanggal check-in tidak boleh di masa lalu");
  }

  const nights = getNights(checkIn, checkOut);
  if (nights.length < 1) throw new AppError(400, "Check-out harus setelah check-in");
  if (nights.length > MAX_NIGHTS) throw new AppError(400, `Maksimal ${MAX_NIGHTS} malam`);

  return { checkIn, checkOut, nights };
}

async function getBookableRoom(db: Db, roomId: number, guests: number) {
  const room = await db.room.findFirst({
    where: { id: roomId, deletedAt: null, property: { deletedAt: null } },
    include: {
      peakSeasonRates: true,
      property: { select: { id: true, name: true, city: true } },
    },
  });
  if (!room) throw new AppError(404, "Kamar tidak ditemukan");
  if (guests > room.maxGuests) {
    throw new AppError(400, `Kamar ini maksimal ${room.maxGuests} tamu`);
  }
  return room;
}

function getNightPrice(basePrice: number, night: Date, rates: PeakSeasonRate[]) {
  const rate = rates
    .filter((r) => r.startDate <= night && night <= r.endDate)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];

  if (!rate) return { price: basePrice, isPeak: false };

  const extra =
    rate.adjustmentType === "NOMINAL"
      ? rate.adjustmentValue
      : Math.round((basePrice * rate.adjustmentValue) / 100);

  return { price: basePrice + extra, isPeak: true };
}

function calculatePrice(basePrice: number, nights: Date[], rates: PeakSeasonRate[]) {
  const breakdown = nights.map((night) => ({
    date: formatDateOnly(night),
    ...getNightPrice(basePrice, night, rates),
  }));
  const totalPrice = breakdown.reduce((sum, n) => sum + n.price, 0);
  return { breakdown, totalPrice };
}

async function assertRoomAvailable(
  db: Db,
  room: { id: number; quantity: number },
  checkIn: Date,
  checkOut: Date,
  nights: Date[],
) {
  const blocked = await db.roomAvailability.findFirst({
    where: {
      roomId: room.id,
      isAvailable: false,
      startDate: { lt: checkOut },
      endDate: { gte: checkIn },
    },
  });
  if (blocked) throw new AppError(409, "Kamar tidak tersedia di tanggal yang dipilih");

  const overlapping = await db.transaction.findMany({
    where: {
      roomId: room.id,
      checkIn: { lt: checkOut },
      checkOut: { gt: checkIn },
      OR: [
        { status: { in: ["WAITING_CONFIRMATION", "PROCESSED"] } },
        { status: "WAITING_PAYMENT", paymentDeadline: { gt: new Date() } },
      ],
    },
    select: { checkIn: true, checkOut: true },
  });

  const isFull = nights.some((night) => {
    const booked = overlapping.filter((t) => t.checkIn <= night && night < t.checkOut).length;
    return booked >= room.quantity;
  });
  if (isFull) throw new AppError(409, "Kamar sudah penuh di tanggal yang dipilih");
}

async function generateOrderNumber(db: Db, checkIn: Date) {
  const prefix = `ENP-${formatDateOnly(checkIn).slice(2).replaceAll("-", "")}-`;
  const count = await db.transaction.count({
    where: { orderNumber: { startsWith: prefix } },
  });
  return prefix + String(count + 1).padStart(4, "0");
}

export async function expireOverdueTransactions(where: Prisma.TransactionWhereInput = {}) {
  const now = new Date();
  const result = await prisma.transaction.updateMany({
    where: { ...where, status: "WAITING_PAYMENT", paymentDeadline: { lt: now } },
    data: { status: "CANCELLED", cancelledBy: "SYSTEM", cancelledAt: now },
  });
  return result.count;
}

export async function getQuote(input: QuoteInput) {
  const { checkIn, checkOut, nights } = parseStay(input);
  const room = await getBookableRoom(prisma, input.roomId, input.guests);
  await assertRoomAvailable(prisma, room, checkIn, checkOut, nights);
  const { breakdown, totalPrice } = calculatePrice(room.basePrice, nights, room.peakSeasonRates);

  return {
    room: { id: room.id, name: room.name, maxGuests: room.maxGuests },
    property: room.property,
    checkIn: input.checkIn,
    checkOut: input.checkOut,
    nights: nights.length,
    guests: input.guests,
    breakdown,
    totalPrice,
  };
}

export async function createTransaction(userId: number, input: CreateTransactionInput) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.deletedAt) throw new AppError(401, "User tidak ditemukan");
  if (user.role !== "USER") throw new AppError(403, "Hanya akun user yang bisa memesan");
  if (!user.isVerified) throw new AppError(403, "Verifikasi email dulu sebelum memesan");

  const { checkIn, checkOut, nights } = parseStay(input);

  try {
    return await prisma.$transaction(
      async (tx) => {
        const room = await getBookableRoom(tx, input.roomId, input.guests);
        await assertRoomAvailable(tx, room, checkIn, checkOut, nights);
        const { breakdown, totalPrice } = calculatePrice(room.basePrice, nights, room.peakSeasonRates);
        const orderNumber = await generateOrderNumber(tx, checkIn);

        return tx.transaction.create({
          data: {
            orderNumber,
            userId,
            roomId: room.id,
            checkIn,
            checkOut,
            guests: input.guests,
            totalPrice,
            priceBreakdown: breakdown,
            paymentMethod: input.paymentMethod,
            paymentDeadline: new Date(Date.now() + PAYMENT_WINDOW_MS),
          },
        });
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 10000 },
    );
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && ["P2034", "P2002"].includes(err.code)) {
      throw new AppError(409, "Kamar baru saja dipesan orang lain, silakan coba lagi");
    }
    throw err;
  }
}

const roomSummarySelect = {
  id: true,
  name: true,
  property: { select: { id: true, name: true, city: true, images: true } },
} satisfies Prisma.RoomSelect;

export async function listTransactions(userId: number, query: ListTransactionsInput) {
  await expireOverdueTransactions({ userId });

  const where: Prisma.TransactionWhereInput = { userId };
  if (query.status) where.status = query.status;
  if (query.orderNumber) {
    where.orderNumber = { contains: query.orderNumber, mode: "insensitive" };
  }
  if (query.from) where.checkOut = { gt: toDateOnly(query.from) };
  if (query.to) where.checkIn = { lte: toDateOnly(query.to) };

  const [items, total, statusGroups] = await Promise.all([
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
        cancelledBy: true,
        cancelledAt: true,
        createdAt: true,
        room: { select: roomSummarySelect },
        review: { select: { id: true } },
      },
    }),
    prisma.transaction.count({ where }),
    prisma.transaction.groupBy({ by: ["status"], where: { userId }, _count: { _all: true } }),
  ]);

  const counts = { ALL: 0, WAITING_PAYMENT: 0, WAITING_CONFIRMATION: 0, PROCESSED: 0, CANCELLED: 0 };
  for (const group of statusGroups) {
    counts[group.status] = group._count._all;
    counts.ALL += group._count._all;
  }

  const data = items.map((item) => ({
    ...item,
    canReview: canReview(item),
  }));

  return {
    data,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
    counts,
  };
}

export async function getTransactionDetail(userId: number, id: number) {
  await expireOverdueTransactions({ id, userId });

  const transaction = await prisma.transaction.findFirst({
    where: { id, userId },
    include: {
      room: {
        select: {
          id: true,
          name: true,
          maxGuests: true,
          property: {
            select: {
              id: true,
              name: true,
              address: true,
              city: true,
              province: true,
              images: true,
              tenant: {
                select: {
                  name: true,
                  businessName: true,
                  bankName: true,
                  bankAccountNumber: true,
                  bankAccountName: true,
                },
              },
            },
          },
        },
      },
      review: {
        select: {
          id: true,
          rating: true,
          comment: true,
          tenantReply: true,
          repliedAt: true,
          createdAt: true,
        },
      },
    },
  });
  if (!transaction) throw new AppError(404, "Pesanan tidak ditemukan");
  return { ...transaction, canReview: canReview(transaction) };
}

export async function uploadPaymentProof(
  userId: number,
  id: number,
  file: Express.Multer.File | undefined,
) {
  if (!file) throw new AppError(400, "Pilih file bukti pembayaran (.jpg atau .png)");

  const transaction = await getTransactionDetail(userId, id);
  if (transaction.paymentMethod !== "MANUAL_TRANSFER") {
    throw new AppError(400, "Pesanan ini dibayar lewat payment gateway, tidak perlu upload bukti");
  }
  if (transaction.status === "CANCELLED") {
    throw new AppError(400, "Pesanan sudah dibatalkan");
  }
  if (transaction.status !== "WAITING_PAYMENT") {
    throw new AppError(400, "Bukti pembayaran sudah dikirim");
  }

  const url = await uploadImage(file.buffer, "enap/payment-proofs");

  const updated = await prisma.transaction.updateMany({
    where: { id, userId, status: "WAITING_PAYMENT", paymentDeadline: { gt: new Date() } },
    data: { status: "WAITING_CONFIRMATION", paymentProofUrl: url, proofUploadedAt: new Date() },
  });
  if (updated.count === 0) {
    throw new AppError(409, "Batas waktu pembayaran sudah lewat, pesanan dibatalkan otomatis");
  }

  return getTransactionDetail(userId, id);
}

export async function cancelTransaction(userId: number, id: number) {
  const transaction = await getTransactionDetail(userId, id);
  if (transaction.status === "CANCELLED") {
    throw new AppError(400, "Pesanan sudah dibatalkan");
  }
  if (transaction.status !== "WAITING_PAYMENT" || transaction.paymentProofUrl) {
    throw new AppError(400, "Pesanan tidak bisa dibatalkan setelah bukti pembayaran dikirim");
  }

  // Midtrans: tolak kalau ternyata sudah lunas, expire kalau masih pending (mis. VA sudah dibuat)
  await stopGatewayPayment(transaction);

  const updated = await prisma.transaction.updateMany({
    where: { id, userId, status: "WAITING_PAYMENT", paymentProofUrl: null },
    data: { status: "CANCELLED", cancelledBy: "USER", cancelledAt: new Date() },
  });
  if (updated.count === 0) {
    throw new AppError(409, "Status pesanan baru saja berubah, muat ulang halaman");
  }

  return getTransactionDetail(userId, id);
}
