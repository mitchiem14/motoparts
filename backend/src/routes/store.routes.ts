import { Router } from "express";
import { getPublicStoreConfig } from "../config/policy";

const router = Router();

// GET /api/store/config - các thông số chính sách công khai để frontend hiển thị đúng với backend
router.get("/config", (_req, res) => {
  res.json({ success: true, data: getPublicStoreConfig() });
});

export default router;
