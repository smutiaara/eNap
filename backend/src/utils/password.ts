import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

function derivePassword(password: string, salt: Buffer) {
  return new Promise<Buffer>((resolve, reject) => {
    scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(key));
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derivePassword(password, salt);
  return `scrypt:${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function passwordMatches(password: string, stored: string | null | undefined) {
  const match = stored?.match(/^scrypt:([0-9a-f]{32}):([0-9a-f]{128})$/);
  const salt = match ? Buffer.from(match[1], "hex") : Buffer.alloc(16);
  const key = await derivePassword(password, salt);
  return Boolean(match && timingSafeEqual(key, Buffer.from(match[2], "hex")));
}
