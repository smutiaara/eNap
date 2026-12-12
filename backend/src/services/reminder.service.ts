import { prisma } from "../lib/prisma.js";
import { toDateOnly, todayInJakarta } from "../utils/date.js";
import { bookingEmailInclude, sendCheckInReminder } from "./notification.service.js";

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Kirim email pengingat check-in untuk pesanan Confirmed (PROCESSED) yang check-in-nya besok (H-1, WIB).
 * Jadwal: setiap hari pukul 12.00 WIB.
 * - Production: Vercel Cron memanggil GET /api/cron/checkin-reminders ("0 5 * * *" UTC = 12.00 WIB, di vercel.json).
 * - Lokal (npm run dev): dicek dari setInterval di index.ts, mulai jalan setelah pukul 12.00 WIB.
 *
 * - Check-in HARI INI yang belum dapat pengingat ikut dikirim juga, untuk jaga-jaga kalau cron kemarin
 *   tidak jalan (Vercel tidak mengulang cron yang gagal).
 * - `reminderSentAt` diisi DULU sebelum email dikirim (updateMany dengan reminderSentAt: null), jadi kalau
 *   cron terpanggil dua kali bersamaan, tiap pesanan tetap hanya dapat satu email.
 * - Kalau email gagal, reminderSentAt dikembalikan ke null supaya dicoba lagi di run berikutnya.
 */
export async function sendCheckInReminders() {
  const today = toDateOnly(todayInJakarta());
  const tomorrow = new Date(today.getTime() + DAY_MS);

  const due = await prisma.transaction.findMany({
    where: {
      status: "PROCESSED",
      reminderSentAt: null,
      checkIn: { gte: today, lte: tomorrow },
    },
    select: { id: true },
    orderBy: { checkIn: "asc" },
  });

  const sent: string[] = [];
  const failed: string[] = [];

  for (const { id } of due) {
    const claimed = await prisma.transaction.updateMany({
      where: { id, reminderSentAt: null },
      data: { reminderSentAt: new Date() },
    });
    if (claimed.count === 0) continue; // sudah diambil proses lain

    const trx = await prisma.transaction.findUniqueOrThrow({
      where: { id },
      include: bookingEmailInclude,
    });

    try {
      await sendCheckInReminder(trx);
      sent.push(trx.orderNumber);
    } catch (err) {
      await prisma.transaction.update({ where: { id }, data: { reminderSentAt: null } });
      failed.push(trx.orderNumber);
      console.error(`Gagal kirim pengingat ${trx.orderNumber}:`, err);
    }
  }

  return { date: todayInJakarta(), checked: due.length, sent, failed };
}
