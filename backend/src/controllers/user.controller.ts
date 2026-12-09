/// <reference path="../types/express.d.ts" />
import type { Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";

export async function getMe(req: Request, res: Response) {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, name: true, email: true, role: true, isVerified: true },
  });
  if (!user) throw new AppError(404, "User tidak ditemukan");
  res.json({ data: user });
}
