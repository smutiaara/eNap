import { Router } from "express";
import { createReview, listPropertyReviews } from "../controllers/review.controller.js";
import { devAuth } from "../middlewares/devAuth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

// Tanpa login: tampil di halaman detail properti
router.get("/property/:propertyId", listPropertyReviews);

router.post("/", devAuth, requireRole("USER"), createReview);

export default router;
