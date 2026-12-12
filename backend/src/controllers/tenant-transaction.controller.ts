/// <reference path="../types/express.d.ts" />
import type { Request, Response } from "express";
import { AppError } from "../utils/AppError.js";
import { parseId } from "../utils/parseId.js";
import {
  rejectPaymentSchema,
  tenantListTransactionsSchema,
} from "../validations/tenant-transaction.validation.js";
import * as tenantTransactionService from "../services/tenant-transaction.service.js";

export async function listTenantTransactions(req: Request, res: Response) {
  const parsed = tenantListTransactionsSchema.safeParse(req.query);
  if (!parsed.success) throw new AppError(400, parsed.error.issues[0].message);

  const result = await tenantTransactionService.listTenantTransactions(req.user!.id, parsed.data);
  res.json(result);
}

export async function acceptPayment(req: Request, res: Response) {
  const { data, emailSent } = await tenantTransactionService.acceptPayment(
    req.user!.id,
    parseId(req.params.id),
  );
  res.json({
    message: emailSent
      ? "Pembayaran diterima, email konfirmasi terkirim ke tamu"
      : "Pembayaran diterima, tapi email ke tamu gagal terkirim",
    data,
    emailSent,
  });
}

export async function rejectPayment(req: Request, res: Response) {
  const parsed = rejectPaymentSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(400, parsed.error.issues[0].message);

  const data = await tenantTransactionService.rejectPayment(
    req.user!.id,
    parseId(req.params.id),
    parsed.data.reason,
  );
  res.json({ message: "Pembayaran ditolak, pesanan kembali menunggu pembayaran", data });
}

export async function cancelByTenant(req: Request, res: Response) {
  const data = await tenantTransactionService.cancelByTenant(req.user!.id, parseId(req.params.id));
  res.json({ message: "Pesanan dibatalkan", data });
}
