import { AppError } from "./AppError.js";

export function parseId(value: unknown) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) throw new AppError(400, "ID pesanan tidak valid");
  return id;
}
