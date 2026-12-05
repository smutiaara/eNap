import type { Request, Response } from "express";

// TODO: login, verifyEmail, resetPassword
export async function register(req: Request, res: Response) {
  res.status(501).json({ message: "Fitur register belum dibuat" });
}