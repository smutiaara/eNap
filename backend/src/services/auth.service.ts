import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import type { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { frontendOrigin } from "../utils/authSession.js";
import { sendMail } from "../utils/mailer.js";
import { hashPassword, passwordMatches } from "../utils/password.js";
import { tokenHash } from "../utils/verificationToken.js";
import type { login, registration, verification } from "../validations/auth.validation.js";
import { verifyEmailTemplate } from "../views/emails/verify-email.js";

type Registration = z.infer<typeof registration>;
const verificationWindow = 60 * 60 * 1000;

async function createOrFindPendingUser(db: Prisma.TransactionClient, input: Registration) {
  const { role, email, name, businessName } = input;
  const user = await db.user.upsert({
    where: { email }, update: {},
    create: { email, name, role, businessName: role === "TENANT" ? businessName : undefined },
  });
  if (user.deletedAt || user.isVerified || user.authProvider !== "EMAIL" || role !== user.role) {
    throw new AppError(409, "This email is already registered. Use the sign-in page.");
  }
  return user;
}

async function createVerification(db: Prisma.TransactionClient, input: Registration, hash: string) {
  const user = await createOrFindPendingUser(db, input);
  const recent = await db.verification.findFirst({ where: {
    userId: user.id, type: "EMAIL_VERIFICATION", createdAt: { gt: new Date(Date.now() - 60_000) },
  } });
  if (recent) throw new AppError(429, "Please wait a minute before requesting another email.");
  return db.verification.create({ data: {
    userId: user.id, token: hash, type: "EMAIL_VERIFICATION", expiresAt: new Date(Date.now() + verificationWindow),
  }, include: { user: true } });
}

async function issueVerification(input: Registration, hash: string) {
  try {
    return await prisma.$transaction((db) => createVerification(db, input, hash), {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && ["P2002", "P2034"].includes(error.code)) {
      throw new AppError(409, "A registration request is already in progress. Please try again.");
    }
    throw error;
  }
}

export async function registerWithEmail(input: Registration) {
  const origin = frontendOrigin();
  const token = randomBytes(32).toString("hex");
  const record = await issueVerification(input, tokenHash(token));
  try {
    await sendMail(record.user.email, "Verify your eNap account", verifyEmailTemplate, {
      name: record.user.name, verificationUrl: `${origin}/verify-email#token=${token}`,
    });
  } catch {
    await prisma.verification.deleteMany({ where: { id: record.id, usedAt: null } });
    throw new AppError(502, "We could not send the verification email. Please try again.");
  }
}

function invalidVerification() {
  return new AppError(400, "This verification link is invalid or expired. Sign up again to request a new link.");
}

async function consumeVerification(db: Prisma.TransactionClient, id: number, userId: number, password: string) {
  const token = await db.verification.updateMany({
    where: { id, usedAt: null, expiresAt: { gt: new Date() } }, data: { usedAt: new Date() },
  });
  if (!token.count) throw invalidVerification();
  const user = await db.user.updateMany({
    where: { id: userId, deletedAt: null, isVerified: false, authProvider: "EMAIL" },
    data: { password, isVerified: true },
  });
  if (!user.count) throw invalidVerification();
}

export async function verifyRegistration(input: z.infer<typeof verification>) {
  const record = await prisma.verification.findUnique({
    where: { token: tokenHash(input.token), type: "EMAIL_VERIFICATION" },
    select: { id: true, userId: true, usedAt: true, expiresAt: true, user: { select: { role: true } } },
  });
  if (!record || record.usedAt || record.expiresAt <= new Date()) throw invalidVerification();
  const password = await hashPassword(input.password);
  await prisma.$transaction((db) => consumeVerification(db, record.id, record.userId, password));
  return record.user.role;
}

export async function loginWithEmail(input: z.infer<typeof login>) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  const matches = await passwordMatches(input.password, user?.password);
  if (!user || !matches || user.deletedAt || !user.isVerified || user.authProvider !== "EMAIL") {
    throw new AppError(401, "Incorrect email or password.");
  }
  if (user.role !== input.role) {
    throw new AppError(403, `Select ${user.role === "TENANT" ? "Tenant" : "User"} to log in with this account.`);
  }
  return user;
}
