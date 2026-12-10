import { Router } from "express";
import healthRoutes from "./health.routes.js";
import transactionRoutes from "./transaction.routes.js";
import userRoutes from "./user.routes.js";
import propertyRoutes from "./property.routes.js";

const router = Router();

router.use("/", healthRoutes);
router.use("/transactions", transactionRoutes);
router.use("/users", userRoutes);
router.use("/properties", propertyRoutes);

export default router;
