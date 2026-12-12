import "dotenv/config";
import express from "express";
import router from "./routes/apiIndex.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { expireOverdueTransactions } from "./services/transaction.service.js";
import { sendCheckInReminders } from "./services/reminder.service.js";
import { hourInJakarta } from "./utils/date.js";

const app = express();
app.use(express.json());

app.use("/api", router);
app.use(errorHandler);

if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 8000;
  app.listen(PORT, () => console.log(`Server di http://localhost:${PORT}`));

  setInterval(() => {
    expireOverdueTransactions()
      .then((count) => {
        if (count > 0) console.log(` ${count} pesanan dibatalkan otomatis (lewat batas bayar)`);
      })
      .catch((err) => console.error("Gagal auto-cancel:", err));
  }, 60 * 1000);

  // Pengingat check-in H-1 untuk server lokal (di Vercel dijalankan oleh Vercel Cron).
  // Dicek tiap 5 menit; mulai pukul 12.00 WIB email untuk check-in besok dikirim.
  // Aman dicek berulang karena tiap pesanan ditandai reminderSentAt setelah terkirim.
  setInterval(() => {
    if (hourInJakarta() < 12) return;
    sendCheckInReminders()
      .then((result) => {
        if (result.sent.length > 0) {
          console.log(` Pengingat check-in terkirim: ${result.sent.join(", ")}`);
        }
      })
      .catch((err) => console.error("Gagal kirim pengingat check-in:", err));
  }, 5 * 60 * 1000);
}

export default app;
