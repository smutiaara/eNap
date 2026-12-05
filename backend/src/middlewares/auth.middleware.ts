import type { Request, Response, NextFunction } from "express";

// TODO: cek token login dari cookie, lalu isi req.user
export function authenticate(req: Request, res: Response, next: NextFunction) {
  next();
}

// TODO: cek role USER / TENANT
export function authorize(req: Request, res: Response, next: NextFunction) {
  next();
}