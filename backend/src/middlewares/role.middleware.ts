/// <reference path="../types/express.d.ts" />
import type { Request, Response, NextFunction } from "express";
import type { Role } from "@prisma/client";
import { AppError } from "../utils/AppError.js";

// Dipasang SETELAH devAuth/authenticate (yang mengisi req.user).
// 401 = belum login, 403 = sudah login tapi role-nya tidak boleh.
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) throw new AppError(401, "Kamu harus login dulu");
    if (!roles.includes(req.user.role)) {
      throw new AppError(403, "Kamu tidak punya akses ke halaman ini");
    }
    next();
  };
}
