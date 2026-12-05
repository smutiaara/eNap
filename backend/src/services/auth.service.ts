import { prisma } from "../lib/prisma.js";

// TODO: logika register, login, verifikasi email, reset password
export async function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}