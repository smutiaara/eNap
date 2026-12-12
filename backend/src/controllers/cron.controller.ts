import type { Request, Response } from "express";
import { sendCheckInReminders } from "../services/reminder.service.js";

export async function runCheckInReminders(_req: Request, res: Response) {
  const result = await sendCheckInReminders();
  res.json({
    message: `${result.sent.length} email pengingat check-in terkirim`,
    data: result,
  });
}
