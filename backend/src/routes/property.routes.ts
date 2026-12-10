import { Router } from "express";
import { z } from "zod";
import { searchStays } from "../services/propertySearch.service.js";
import { todayInJakarta } from "../utils/date.js";

const router = Router();
const query = z.object({
  destination: z.string().trim().min(1).max(100),
  checkIn: z.iso.date(),
  nights: z.coerce.number().int().min(1).max(30),
  guests: z.coerce.number().int().min(1),
  rooms: z.coerce.number().int().min(1),
});

router.get("/", async (req, res) => {
  const result = query.safeParse(req.query);
  if (!result.success || result.data.checkIn < todayInJakarta()) {
    res.status(400).json({ message: "Check your destination, dates, guest count, and room count." });
    return;
  }
  res.json(await searchStays(result.data));
});

export default router;
