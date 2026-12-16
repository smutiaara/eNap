import { createHash, randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { frontendOrigin, seal, unseal } from "../utils/authSession.js";
import { googleStart, roleSchema } from "../validations/auth.validation.js";

type GoogleInput = z.infer<typeof googleStart>;
const stateSchema = z.object({
  state: z.string(), verifier: z.string(), role: roleSchema,
  mode: z.enum(["login", "register"]), businessName: z.string().optional(),
});
const profileSchema = z.object({
  sub: z.string().min(1), email: z.email(), email_verified: z.literal(true), name: z.string().optional(),
});

function googleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new AppError(503, "Google sign-in is not configured.");
  return { clientId, clientSecret, redirectUri: `${frontendOrigin()}/api/auth/google/callback` };
}

export function startGoogle(input: GoogleInput) {
  const { clientId, redirectUri } = googleConfig();
  const state = randomBytes(32).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const params = new URLSearchParams({
    client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: "openid email profile",
    state, code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256", prompt: "select_account",
  });
  return {
    url: `https://accounts.google.com/o/oauth2/v2/auth?${params}`,
    cookie: seal("google", { ...input, state, verifier }, 600),
  };
}

export function readGoogleState(cookie: string | undefined) {
  return cookie ? stateSchema.safeParse(unseal(cookie, "google")).data : undefined;
}

async function exchangeCode(code: string, verifier: string) {
  const { clientId, clientSecret, redirectUri } = googleConfig();
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({
      code, code_verifier: verifier, grant_type: "authorization_code",
      client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri,
    }),
  });
  const token = z.object({ access_token: z.string().min(1) }).safeParse(await response.json());
  if (!response.ok || !token.success) throw new AppError(401, "Google could not confirm this sign-in.");
  return token.data.access_token;
}

async function googleProfile(accessToken: string) {
  const response = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(8000),
  });
  const profile = profileSchema.safeParse(await response.json());
  if (!response.ok || !profile.success) throw new AppError(401, "Google could not confirm your email.");
  return profile.data;
}

function googleAccountConflict() {
  return new AppError(409, "An account already uses this email. Sign in using your original method.");
}

async function createGoogleAccount(profile: z.infer<typeof profileSchema>, input: GoogleInput) {
  const email = profile.email.toLowerCase();
  try {
    return await prisma.user.create({ data: {
      email, name: profile.name?.trim().slice(0, 100) || email.split("@")[0], role: input.role,
      authProvider: "GOOGLE", googleId: profile.sub, isVerified: true,
      businessName: input.role === "TENANT" ? input.businessName : undefined,
    } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw googleAccountConflict();
    throw error;
  }
}

export async function finishGoogle(code: string, state: z.infer<typeof stateSchema>) {
  const profile = await googleProfile(await exchangeCode(code, state.verifier));
  const user = await prisma.user.findUnique({ where: { googleId: profile.sub } });
  if (user) {
    if (user.deletedAt || !user.isVerified || user.role !== state.role) {
      throw new AppError(403, "This Google account is unavailable for the selected account type.");
    }
    return user;
  }
  if (state.mode === "login") throw new AppError(401, "Google is not linked to this account. Sign up or use your original method.");
  return createGoogleAccount(profile, state);
}
