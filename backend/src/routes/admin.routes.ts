import { Router } from "express";
import { getDashboard } from "../controllers/dashboard.controller";
import { protect, authorize } from "../middlewares/auth.middleware";

const router = Router();

// Toàn bộ route trong nhóm này chỉ dành cho Admin
router.use(protect, authorize("admin"));

router.get("/dashboard", getDashboard);

export default router;
