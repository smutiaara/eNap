import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { hasCheckedOut } from "../utils/date.js";
import type { CreateReviewInput, ListReviewsInput } from "../validations/review.validation.js";

// Kolom yang boleh dilihat semua orang (email user tidak ikut dikirim)
const publicReviewSelect = {
  id: true,
  rating: true,
  comment: true,
  tenantReply: true,
  repliedAt: true,
  createdAt: true,
  user: { select: { name: true } },
} satisfies Prisma.ReviewSelect;

// Tenant juga perlu tahu review ini untuk properti dan pesanan yang mana
const tenantReviewSelect = {
  ...publicReviewSelect,
  property: { select: { id: true, name: true } },
  transaction: { select: { orderNumber: true, checkIn: true, checkOut: true } },
} satisfies Prisma.ReviewSelect;

function buildMeta(query: ListReviewsInput, total: number) {
  return {
    page: query.page,
    limit: query.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / query.limit)),
  };
}

// Pesanan harus milik user, sudah PROCESSED, sudah lewat check-out, dan belum direview
async function findReviewableTransaction(userId: number, transactionId: number) {
  const transaction = await prisma.transaction.findFirst({
    where: { id: transactionId, userId },
    include: { room: { select: { propertyId: true } }, review: { select: { id: true } } },
  });
  if (!transaction) throw new AppError(404, "Pesanan tidak ditemukan");
  if (transaction.status !== "PROCESSED") {
    throw new AppError(400, "Hanya pesanan yang sudah dikonfirmasi yang bisa direview");
  }
  if (!hasCheckedOut(transaction.checkOut)) {
    throw new AppError(400, "Review baru bisa diberikan setelah tanggal check-out");
  }
  if (transaction.review) throw new AppError(409, "Pesanan ini sudah pernah direview");
  return transaction;
}

export async function createReview(userId: number, input: CreateReviewInput) {
  const transaction = await findReviewableTransaction(userId, input.transactionId);
  const data = { ...input, userId, propertyId: transaction.room.propertyId };

  try {
    return await prisma.review.create({ data, select: publicReviewSelect });
  } catch (err) {
    // P2002 = transactionId sudah dipakai (mis. tombol submit terklik dua kali)
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new AppError(409, "Pesanan ini sudah pernah direview");
    }
    throw err;
  }
}

export async function listPropertyReviews(propertyId: number, query: ListReviewsInput) {
  const where: Prisma.ReviewWhereInput = { propertyId, property: { deletedAt: null } };

  const [data, summary] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: publicReviewSelect,
    }),
    prisma.review.aggregate({ where, _avg: { rating: true }, _count: { _all: true } }),
  ]);

  const total = summary._count._all;
  return { data, averageRating: summary._avg.rating, meta: buildMeta(query, total) };
}

export async function listTenantReviews(tenantId: number, query: ListReviewsInput) {
  const where: Prisma.ReviewWhereInput = { property: { tenantId } };

  const [data, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      select: tenantReviewSelect,
    }),
    prisma.review.count({ where }),
  ]);

  return { data, meta: buildMeta(query, total) };
}

export async function replyReview(tenantId: number, id: number, reply: string) {
  // Review di properti tenant lain -> 404, sama seperti di transaksi tenant
  const review = await prisma.review.findFirst({ where: { id, property: { tenantId } } });
  if (!review) throw new AppError(404, "Review tidak ditemukan");

  // tenantReply: null ikut di where, supaya balasan yang sudah ada tidak tertimpa
  const updated = await prisma.review.updateMany({
    where: { id, tenantReply: null },
    data: { tenantReply: reply, repliedAt: new Date() },
  });
  if (updated.count === 0) throw new AppError(409, "Review ini sudah dibalas");

  return prisma.review.findUniqueOrThrow({ where: { id }, select: tenantReviewSelect });
}
