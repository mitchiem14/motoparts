import { Router } from "express";
import {
  listProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  attachProductImages,
  removeProductImage,
} from "../controllers/product.controller";
import { protect, authorize } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { uploadProductImages } from "../middlewares/upload.middleware";
import { createProductSchema, updateProductSchema, listProductQuerySchema } from "../validations/product.validation";

const router = Router();

// Route công khai - khách hàng xem/lọc sản phẩm không cần đăng nhập
router.get("/", validate(listProductQuerySchema), listProducts);
router.get("/:id", getProductById);

// Route quản trị - bắt buộc đăng nhập + role admin
router.post("/", protect, authorize("admin"), validate(createProductSchema), createProduct);
router.patch("/:id", protect, authorize("admin"), validate(updateProductSchema), updateProduct);
router.delete("/:id", protect, authorize("admin"), deleteProduct);
router.patch("/:id/images", protect, authorize("admin"), uploadProductImages, attachProductImages);
router.delete("/:id/images", protect, authorize("admin"), removeProductImage);

export default router;
