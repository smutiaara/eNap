import type { Request, Response } from "express";
import type { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { loginWithEmail, registerWithEmail, verifyRegistration } from "../services/auth.service.js";
import { finishGoogle, readGoogleState, startGoogle } from "../services/googleAuth.service.js";
import { requestPasswordReset, resetPassword } from "../services/passwordReset.service.js";
import { AppError } from "../utils/AppError.js";
import { authCookieOptions, clearSession, frontendOrigin, readCookie, readSession, setSession } from "../utils/authSession.js";
import { googleStart, login, registration, resetRequest, verification } from "../validations/auth.validation.js";

const googleCookie = "enap_google_state";

function parse<T>(schema: z.ZodType<T>, data: unknown) {
  const result = schema.safeParse(data);
  if (!result.success) throw new AppError(400, result.error.issues[0]?.message ?? "Check your information.");
  return result.data;
}

export async function register(req: Request, res: Response) {
  await registerWithEmail(parse(registration, req.body));
  res.status(201).json({ message: "Check your email for a verification link." });
}

export async function verifyEmail(req: Request, res: Response) {
  const role = await verifyRegistration(parse(verification, req.body));
  res.json({ role });
}

export async function signIn(req: Request, res: Response) {
  const user = await loginWithEmail(parse(login, req.body));
  setSession(res, user.id);
  res.json({ role: user.role });
}

export async function forgotPassword(req: Request, res: Response) {
  const { email } = parse(resetRequest, req.body);
  await requestPasswordReset(email);
  res.json({ message: "If an email-password account matches this address, we’ll send a reset link." });
}

export async function confirmPasswordReset(req: Request, res: Response) {
  const role = await resetPassword(parse(verification, req.body));
  res.json({ role });
}

export async function session(req: Request, res: Response) {
  const id = readSession(req);
  res.set("Cache-Control", "no-store");
  const user = id ? await prisma.user.findFirst({
    where: { id, deletedAt: null, isVerified: true }, select: { name: true, role: true },
  }) : null;
  res.json({ user });
}

export function signOut(_req: Request, res: Response) {
  clearSession(res);
  res.sendStatus(204);
}

export function beginGoogle(req: Request, res: Response) {
  const { url, cookie } = startGoogle(parse(googleStart, req.body));
  res.cookie(googleCookie, cookie, authCookieOptions(600_000));
  res.json({ url });
}

function googleReturnPath(state: ReturnType<typeof readGoogleState>) {
  const root = state?.role === "TENANT" ? "/tenant-" : "/";
  return root + (state?.mode === "register" ? "register" : "login");
}

export async function googleCallback(req: Request, res: Response) {
  const state = readGoogleState(readCookie(req, googleCookie));
  res.clearCookie(googleCookie, authCookieOptions());
  try {
    if (!state || req.query.state !== state.state || typeof req.query.code !== "string") {
      throw new AppError(400, "Google sign-in was cancelled or expired. Please try again.");
    }
    const user = await finishGoogle(req.query.code, state);
    setSession(res, user.id);
    res.redirect(frontendOrigin());
  } catch (error) {
    const message = error instanceof AppError ? error.message : "Google sign-in is unavailable. Please try again.";
    res.redirect(`${frontendOrigin()}${googleReturnPath(state)}?${new URLSearchParams({ googleError: message })}`);
  }
}
