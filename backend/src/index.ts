import "dotenv/config";
import express from "express";
import router from "./routes/index.js";

const app = express();
app.use(express.json());

app.use("/api", router);

if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 8000;
  app.listen(PORT, () => console.log(`Server di http://localhost:${PORT}`));
}

export default app;
