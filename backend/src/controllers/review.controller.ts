/// <reference path="../types/express.d.ts" />
import type { Request, Response } from "express";
import { AppError } from "../utils/AppError.js";
import { parseId } from "../utils/parseId.js";
import {
  createReviewSchema,
  listReviewsSchema,
  replyReviewSchema,
} from "../validations/review.validation.js";
import * as reviewService from "../services/review.service.js";

export async function createReview(req: Request, res: Response) {
  const parsed = createReviewSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(400, parsed.error.issues[0].message);

  const data = await reviewService.createReview(req.user!.id, parsed.data);
  res.status(201).json({ message: "Review berhasil dikirim", data });
}

export async function listPropertyReviews(req: Request, res: Response) {
  const parsed = listReviewsSchema.safeParse(req.query);
  if (!parsed.success) throw new AppError(400, parsed.error.issues[0].message);

  const propertyId = parseId(req.params.propertyId, "properti");
  const result = await reviewService.listPropertyReviews(propertyId, parsed.data);
  res.json(result);
}

export async function listTenantReviews(req: Request, res: Response) {
  const parsed = listReviewsSchema.safeParse(req.query);
  if (!parsed.success) throw new AppError(400, parsed.error.issues[0].message);

  const result = await reviewService.listTenantReviews(req.user!.id, parsed.data);
  res.json(result);
}

export async function replyReview(req: Request, res: Response) {
  const parsed = replyReviewSchema.safeParse(req.body);
  if (!parsed.success) throw new AppError(400, parsed.error.issues[0].message);

  const id = parseId(req.params.id, "review");
  const data = await reviewService.replyReview(req.user!.id, id, parsed.data.reply);
  res.json({ message: "Balasan berhasil dikirim", data });
}
