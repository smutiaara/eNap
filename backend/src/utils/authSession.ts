import { createHmac, timingSafeEqual } from "node:crypto";
import type { CookieOptions, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "./AppError.js";

const sessionCookie = "enap_session";
const sessionSeconds = 60 * 60 * 24 * 7;
const envelope = z.object({ purpose: z.string(), expiresAt: z.number(), data: z.unknown() });

function sign(value: string) {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new AppError(503, "Account access is not configured.");
  return createHmac("sha256", secret).update(value).digest("base64url");
}

export function frontendOrigin() {
  const configured = process.env.FRONTEND_URL || process.env.APP_URL;
  if (!configured) throw new AppError(503, "Account access is not configured.");
  return new URL(configured).origin;
}

export function authCookieOptions(maxAge?: number): CookieOptions {
  return {
    httpOnly: true, sameSite: "lax", secure: frontendOrigin().startsWith("https:"),
    path: "/", ...(maxAge === undefined ? {} : { maxAge }),
  };
}

export function readCookie(req: Request, name: string) {
  const entry = req.headers.cookie?.split(";").map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${name}=`));
  return entry?.slice(name.length + 1);
}

export function seal(purpose: string, data: unknown, seconds: number) {
  const body = Buffer.from(JSON.stringify({ purpose, data, expiresAt: Date.now() + seconds * 1000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function unseal(token: string, purpose: string): unknown {
  const [body, supplied, extra] = token.split(".");
  if (!body || !supplied || extra !== undefined) return null;
  const expected = sign(body);
  if (supplied.length !== expected.length || Buffer.byteLength(supplied) !== expected.length) return null;
  if (!timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))) return null;
  const parsed = envelope.safeParse(JSON.parse(Buffer.from(body, "base64url").toString()));
  if (!parsed.success || parsed.data.purpose !== purpose || parsed.data.expiresAt <= Date.now()) return null;
  return parsed.data.data;
}

export function readSession(req: Request) {
  const cookie = readCookie(req, sessionCookie);
  return cookie
    ? z.number().int().positive().safeParse(unseal(cookie, "session")).data ?? null
    : undefined;
}

export function setSession(res: Response, userId: number) {
  res.cookie(sessionCookie, seal("session", userId, sessionSeconds), authCookieOptions(sessionSeconds * 1000));
}

export function clearSession(res: Response) {
  res.clearCookie(sessionCookie, authCookieOptions());
}

export function checkRequestOrigin(req: Request) {
  if (req.get("origin") !== frontendOrigin()) throw new AppError(403, "Request origin is not allowed.");
}
