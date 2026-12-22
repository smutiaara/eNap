import { Router } from "express";
import {
  cancelTransaction,
  createTransaction,
  getQuote,
  getTransactionDetail,
  listTransactions,
  uploadPaymentProof,
} from "../controllers/transaction.controller.js";
import { checkPaymentStatus, getPaymentToken } from "../controllers/payment.controller.js";
import { devAuth } from "../middlewares/devAuth.middleware.js";
import { uploadPaymentProofFile } from "../middlewares/upload.middleware.js";

const router = Router();

router.get("/quote", getQuote);

router.use(devAuth);

router.post("/", createTransaction);
router.get("/", listTransactions);
router.get("/:id", getTransactionDetail);
router.patch("/:id/payment-proof", uploadPaymentProofFile, uploadPaymentProof);
router.patch("/:id/cancel", cancelTransaction);
router.post("/:id/payment-token", getPaymentToken);
router.post("/:id/payment-status", checkPaymentStatus);

export default router;
