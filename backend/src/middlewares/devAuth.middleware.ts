/// <reference path="../types/express.d.ts" />
import type { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";

export async function devAuth(req: Request, _res: Response, next: NextFunction) {
  const id = Number(req.header("x-dev-user-id"));
  if (!id) throw new AppError(401, "Kamu harus login dulu");

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) throw new AppError(401, "User tidak ditemukan");

  req.user = { id: user.id, role: user.role };
  next();
}
