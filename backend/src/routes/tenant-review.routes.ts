import { Router } from "express";
import { listTenantReviews, replyReview } from "../controllers/review.controller.js";
import { devAuth } from "../middlewares/devAuth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

router.use(devAuth, requireRole("TENANT"));

router.get("/", listTenantReviews);
router.patch("/:id/reply", replyReview);

export default router;
