import "dotenv/config";
import express from "express";
import router from "./routes/apiIndex.routes.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import { expireOverdueTransactions } from "./services/transaction.service.js";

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
}

export default app;
