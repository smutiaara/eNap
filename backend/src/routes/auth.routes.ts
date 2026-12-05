import { Router } from "express";
import { register } from "../controllers/auth.controller.js";

const router = Router();

router.post("/register", register);
// TODO: login, verify-email, reset-password

export default router;