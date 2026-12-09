/// <reference path="../types/express.d.ts" />
import type { Request, Response } from "express";
import { AppError } from "../utils/AppError.js";
import {
  createTransactionSchema,
  listTransactionsSchema,
  quoteSchema,
} from "../validations/transaction.validation.js";
import * as transactionService from "../services/transaction.service.js";

function parseId(value: unknown) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, "ID pesanan tidak valid");
  return id;
}

export async function getQuote(req: Request, res: Response) {
  const parsed = quoteSchema.safeParse(req.query);
  if (!parsed.success) throw new AppError(400, parsed.error.issues[0].message);

  const data = await transactionService.getQuote(parsed.data);
  res.json({ data });
}

export async function createTransaction(req: Request, res: Response) {
  const parsed = createTransactionSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(400, parsed.error.issues[0].message);

  const data = await transactionService.createTransaction(req.user!.id, parsed.data);
  res.status(201).json({ message: "Pesanan berhasil dibuat", data });
}

export async function listTransactions(req: Request, res: Response) {
  const parsed = listTransactionsSchema.safeParse(req.query);
  if (!parsed.success) throw new AppError(400, parsed.error.issues[0].message);

  const result = await transactionService.listTransactions(req.user!.id, parsed.data);
  res.json(result);
}

export async function getTransactionDetail(req: Request, res: Response) {
  const data = await transactionService.getTransactionDetail(req.user!.id, parseId(req.params.id));
  res.json({ data });
}

export async function uploadPaymentProof(req: Request, res: Response) {
  const data = await transactionService.uploadPaymentProof(
    req.user!.id,
    parseId(req.params.id),
    req.file,
  );
  res.json({ message: "Bukti pembayaran terkirim", data });
}

export async function cancelTransaction(req: Request, res: Response) {
  const data = await transactionService.cancelTransaction(req.user!.id, parseId(req.params.id));
  res.json({ message: "Pesanan dibatalkan", data });
}
