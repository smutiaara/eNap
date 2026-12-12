import { z } from "zod";
import { dateString } from "./transaction.validation.js";

export const tenantListTransactionsSchema = z.object({
  status: z
    .enum(["WAITING_PAYMENT", "WAITING_CONFIRMATION", "PROCESSED", "CANCELLED"])
    .optional(),
  // satu kolom cari: nomor booking ATAU nama tamu
  search: z.string().trim().max(50).optional(),
  propertyId: z.coerce.number().int().positive().optional(),
  from: dateString.optional(),
  to: dateString.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const rejectPaymentSchema = z.object({
  reason: z
    .string({ message: "Alasan penolakan wajib diisi" })
    .trim()
    .min(5, "Alasan minimal 5 karakter")
    .max(300, "Alasan maksimal 300 karakter"),
});

export type TenantListTransactionsInput = z.infer<typeof tenantListTransactionsSchema>;
