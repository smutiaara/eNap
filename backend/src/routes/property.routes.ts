import { Router } from "express";
import { z } from "zod";
import { listProperties, searchStays } from "../services/propertySearch.service.js";
import { todayInJakarta } from "../utils/date.js";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../utils/AppError.js";

const router = Router();
router.get("/catalog", async (req, res) => {
  const province = z.string().trim().min(1).max(100).optional().safeParse(req.query.province);
  if (!province.success) {
    res.status(400).json({ message: "Choose a valid province." });
    return;
  }
  res.json(await listProperties(province.data));
});
const query = z.object({
  destination: z.string().trim().min(1).max(100),
  province: z.string().trim().min(1).max(100).optional(),
  city: z.string().trim().min(1).max(100).optional(),
  nearest: z.enum(["true"]).optional(),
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

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!/^[1-9]\d*$/.test(req.params.id) || id > 2147483647) throw new AppError(404, "Property not found.");
  const property = await prisma.property.findFirst({
    where: { id, deletedAt: null },
    select: { name: true, description: true, city: true, province: true, images: true, houseRules: true,
      category: { select: { name: true } },
      rooms: { where: { deletedAt: null, quantity: { gt: 0 } }, orderBy: { basePrice: "asc" },
        select: { id: true, name: true, description: true, basePrice: true, maxGuests: true, images: true } },
    },
  });
  if (!property) throw new AppError(404, "Property not found.");
  res.json(property);
});

export default router;
