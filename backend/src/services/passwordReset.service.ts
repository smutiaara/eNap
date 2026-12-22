import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";
import { frontendOrigin } from "../utils/authSession.js";
import { sendMail } from "../utils/mailer.js";
import { hashPassword } from "../utils/password.js";
import { tokenHash } from "../utils/verificationToken.js";

const resetTemplate = `
  <p>Hi {{name}},</p>
  <p>Use the link below to set a new password for your eNap account.</p>
  <p><a href="{{resetUrl}}">Reset password</a></p>
  <p>This link expires in 30 minutes and can only be used once.</p>
  <p>If you did not request a password reset, you can ignore this email.</p>
`;

async function issueReset(db: Prisma.TransactionClient, email: string, token: string) {
  const user = await db.user.findUnique({
    where: { email, isVerified: true, authProvider: "EMAIL", deletedAt: null, password: { not: null } },
    select: { id: true, email: true, name: true },
  });
  if (!user) return;
  const recent = await db.verification.findFirst({
    where: { userId: user.id, type: "RESET_PASSWORD", createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
  if (recent) return;
  const record = await db.verification.create({
    data: { userId: user.id, type: "RESET_PASSWORD", token: tokenHash(token), expiresAt: new Date(Date.now() + 30 * 60_000) },
  });
  return { id: record.id, user };
}

export async function requestPasswordReset(email: string) {
  const token = randomBytes(32).toString("hex");
  const resetUrl = `${frontendOrigin()}/reset-password/confirm#token=${token}`;
  const record = await prisma.$transaction((db) => issueReset(db, email, token), {
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  }).catch((error: unknown) => {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") return;
    throw error;
  });
  if (!record) return;
  await sendMail(record.user.email, "Reset your eNap password", resetTemplate, { name: record.user.name, resetUrl })
    .catch(async () => {
      console.error("Could not send password reset email");
      await prisma.verification.deleteMany({ where: { id: record.id, usedAt: null } });
    });
}

function invalidReset() {
  return new AppError(400, "This reset link is invalid or expired. Request a new link.");
}

async function saveReset(db: Prisma.TransactionClient, record: { id: number; userId: number }, oldPassword: string, password: string) {
  const updated = await db.user.updateMany({
    where: { id: record.userId, password: oldPassword, deletedAt: null, isVerified: true, authProvider: "EMAIL" },
    data: { password },
  });
  if (!updated.count) throw invalidReset();
  const usedAt = new Date();
  const consumed = await db.verification.updateMany({
    where: { id: record.id, usedAt: null, expiresAt: { gt: usedAt } }, data: { usedAt },
  });
  if (!consumed.count) throw invalidReset();
  await db.verification.updateMany({
    where: { userId: record.userId, type: "RESET_PASSWORD", usedAt: null }, data: { usedAt },
  });
}

export async function resetPassword({ token, password }: { token: string; password: string }) {
  const record = await prisma.verification.findUnique({
    where: { token: tokenHash(token), type: "RESET_PASSWORD" },
    select: { id: true, userId: true, usedAt: true, expiresAt: true, user: { select: { role: true, password: true } } },
  });
  if (!record?.user.password || record.usedAt || record.expiresAt <= new Date()) throw invalidReset();
  const hash = await hashPassword(password);
  await prisma.$transaction((db) => saveReset(db, record, record.user.password!, hash));
  return record.user.role;
}
