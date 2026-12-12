/// <reference path="../types/express.d.ts" />
import type { Request, Response } from "express";
import { parseId } from "../utils/parseId.js";
import * as paymentService from "../services/payment.service.js";

// POST /api/transactions/:id/payment-token
export async function getPaymentToken(req: Request, res: Response) {
  const data = await paymentService.getPaymentToken(req.user!.id, parseId(req.params.id));
  res.json({ data });
}

// POST /api/transactions/:id/payment-status
export async function checkPaymentStatus(req: Request, res: Response) {
  const data = await paymentService.checkPaymentStatus(req.user!.id, parseId(req.params.id));
  res.json({ data });
}

// POST /api/payments/midtrans/notification (dipanggil server Midtrans, tanpa login)
export async function midtransNotification(req: Request, res: Response) {
  const result = await paymentService.handleNotification(req.body ?? {});
  res.json({ message: "OK", data: result });
}
