import path from "node:path";
import multer from "multer";
import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";

const MAX_FILE_SIZE = 1 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png"];
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext) || !ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      return cb(new AppError(400, "Format file harus .jpg atau .png"));
    }
    cb(null, true);
  },
}).single("paymentProof");

export function uploadPaymentProofFile(req: Request, res: Response, next: NextFunction) {
  upload(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") return next(new AppError(400, "Ukuran file maksimal 1MB"));
      return next(new AppError(400, "Upload file gagal, kirim 1 file saja"));
    }
    if (err) return next(err);
    next();
  });
}
