import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";

// Vercel Cron otomatis mengirim header `Authorization: Bearer <CRON_SECRET>`.
// Tanpa header yang cocok, endpoint cron tidak bisa dipicu orang luar.
export function requireCronSecret(req: Request, _res: Response, next: NextFunction) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.header("authorization") !== `Bearer ${secret}`) {
    throw new AppError(401, "Unauthorized");
  }
  next();
}
