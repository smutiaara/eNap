import { Router } from "express";
import { prisma } from "../lib/prisma.js";

const router = Router();

router.get("/health", (req, res) => {
  res.json({ message: "API jalan sudah jalan" });
});

router.get("/db-check", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ message: "sudah nyambung databasenya :)" });
  } catch {
    res.status(500).json({ message: "belum nyambung databasenya :[" });
  }
});

export default router;
