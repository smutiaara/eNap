import { z } from "zod";

export const createReviewSchema = z.object({
  transactionId: z
    .number({ message: "Pesanan wajib dipilih" })
    .int("Pesanan tidak valid")
    .positive("Pesanan tidak valid"),
  rating: z
    .number({ message: "Rating wajib diisi" })
    .int("Rating harus angka bulat")
    .min(1, "Rating minimal 1")
    .max(5, "Rating maksimal 5"),
  comment: z
    .string({ message: "Komentar wajib diisi" })
    .trim()
    .min(5, "Komentar minimal 5 karakter")
    .max(1000, "Komentar maksimal 1000 karakter"),
});

export const replyReviewSchema = z.object({
  reply: z
    .string({ message: "Balasan wajib diisi" })
    .trim()
    .min(2, "Balasan minimal 2 karakter")
    .max(1000, "Balasan maksimal 1000 karakter"),
});

export const listReviewsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type ListReviewsInput = z.infer<typeof listReviewsSchema>;
