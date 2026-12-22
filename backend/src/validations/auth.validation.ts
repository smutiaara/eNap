import { z } from "zod";

export const roleSchema = z.enum(["USER", "TENANT"]);
const email = z.string().trim().max(254).email().toLowerCase();
const name = z.string().trim().min(2).max(100);
const password = z.string().min(8).max(128);
const businessName = name.optional();

export const registration = z.object({ email, name, role: roleSchema, businessName })
  .refine((input) => input.role !== "TENANT" || Boolean(input.businessName), "Enter your business or property name.");

export const login = z.object({ email, password, role: roleSchema });
export const resetRequest = z.object({ email });
export const verification = z.object({ token: z.string().regex(/^[0-9a-f]{64}$/), password });

export const googleStart = z.object({
  role: roleSchema, mode: z.enum(["login", "register"]), businessName,
}).refine((input) => input.mode !== "register" || input.role !== "TENANT" || Boolean(input.businessName),
  "Enter your business or property name before continuing with Google.");
