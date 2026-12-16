import { Router } from "express";
import { beginGoogle, confirmPasswordReset, forgotPassword, googleCallback, register, session, signIn, signOut, verifyEmail } from "../controllers/auth.controller.js";
import { checkRequestOrigin } from "../utils/authSession.js";

const router = Router();

router.use((req, _res, next) => {
  if (req.method === "POST") checkRequestOrigin(req);
  next();
});
router.post("/register", register);
router.post("/verify-email", verifyEmail);
router.post("/login", signIn);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", confirmPasswordReset);
router.post("/logout", signOut);
router.get("/session", session);
router.post("/google/start", beginGoogle);
router.get("/google/callback", googleCallback);

export default router;
