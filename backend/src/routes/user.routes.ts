import { Router } from "express";
import { getMe } from "../controllers/user.controller.js";
import { devAuth } from "../middlewares/devAuth.middleware.js";

const router = Router();

router.get("/me", devAuth, getMe);

export default router;
