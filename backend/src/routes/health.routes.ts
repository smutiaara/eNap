import { Router } from "express";
import { prisma } from "../lib/prisma.js";
import { checkCloudinary } from "../lib/cloudinary.js";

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

router.get("/cloudinary-check", async (req, res) => {
  const result = await checkCloudinary();
  res.status(result.ok ? 200 : 500).json(result);
});

export default router;
