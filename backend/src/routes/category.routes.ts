import { Router } from "express";
import { listCategories, createCategory, updateCategory, deleteCategory } from "../controllers/category.controller";
import { protect, authorize } from "../middlewares/auth.middleware";

const router = Router();

router.get("/", listCategories);
router.post("/", protect, authorize("admin"), createCategory);
router.patch("/:id", protect, authorize("admin"), updateCategory);
router.delete("/:id", protect, authorize("admin"), deleteCategory);

export default router;
