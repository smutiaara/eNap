/// <reference path="../types/express.d.ts" />
import type { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { checkRequestOrigin, readSession } from "../utils/authSession.js";

export async function devAuth(req: Request, _res: Response, next: NextFunction) {
  const session = readSession(req);
  const allowDev = process.env.NODE_ENV !== "production" && process.env.ALLOW_DEV_AUTH === "true";
  const id = session === undefined && allowDev ? Number(req.header("x-dev-user-id")) : session;
  if (!id) throw new AppError(401, "Kamu harus login dulu");
  if (session && !["GET", "HEAD", "OPTIONS"].includes(req.method)) checkRequestOrigin(req);

  const user = await prisma.user.findFirst({ where: { id, deletedAt: null, ...(session && { isVerified: true }) } });
  if (!user) throw new AppError(401, "User tidak ditemukan");

  req.user = { id: user.id, role: user.role };
  next();
}
