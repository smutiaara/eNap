import { Router } from "express";
import { runCheckInReminders } from "../controllers/cron.controller.js";
import { requireCronSecret } from "../middlewares/cron.middleware.js";

const router = Router();

// Dipanggil Vercel Cron (GET) sesuai jadwal di vercel.json
router.get("/checkin-reminders", requireCronSecret, runCheckInReminders);

export default router;
