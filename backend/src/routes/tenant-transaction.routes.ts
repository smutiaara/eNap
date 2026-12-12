import { Router } from "express";
import {
  acceptPayment,
  cancelByTenant,
  listTenantTransactions,
  rejectPayment,
} from "../controllers/tenant-transaction.controller.js";
import { devAuth } from "../middlewares/devAuth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";

const router = Router();

// Semua route di bawah ini: harus login (sementara devAuth) dan role TENANT.
router.use(devAuth, requireRole("TENANT"));

router.get("/", listTenantTransactions);
router.patch("/:id/accept", acceptPayment);
router.patch("/:id/reject", rejectPayment);
router.patch("/:id/cancel", cancelByTenant);

export default router;
