import { z } from "zod";

export const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD");

const stayFields = {
  roomId: z.coerce.number().int().positive("roomId tidak valid"),
  checkIn: dateString,
  checkOut: dateString,
  guests: z.coerce.number().int().min(1, "Minimal 1 tamu"),
};

export const quoteSchema = z.object(stayFields);

export const createTransactionSchema = z.object({
  ...stayFields,
  paymentMethod: z.enum(["MANUAL_TRANSFER", "PAYMENT_GATEWAY"], {
    message: "Pilih metode pembayaran",
  }),
});

export const listTransactionsSchema = z.object({
  status: z
    .enum(["WAITING_PAYMENT", "WAITING_CONFIRMATION", "PROCESSED", "CANCELLED"])
    .optional(),
  orderNumber: z.string().trim().max(30).optional(),
  from: dateString.optional(),
  to: dateString.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(6),
});

export type QuoteInput = z.infer<typeof quoteSchema>;
export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type ListTransactionsInput = z.infer<typeof listTransactionsSchema>;
