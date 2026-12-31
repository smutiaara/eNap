import { AppError } from "./AppError.js";

export function parseId(value: unknown, label = "pesanan") {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, `ID ${label} tidak valid`);
  return id;
}
