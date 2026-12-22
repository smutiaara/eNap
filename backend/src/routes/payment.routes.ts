import { Router } from "express";
import { midtransNotification } from "../controllers/payment.controller.js";

const router = Router();

// Webhook Midtrans. Tanpa login: keasliannya dicek lewat signature_key di service.
// Daftarkan URL ini di dashboard Midtrans: Settings → Configuration → Payment Notification URL
router.post("/midtrans/notification", midtransNotification);

export default router;
