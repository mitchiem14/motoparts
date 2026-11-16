import { Router } from "express";
import {
  createOrder,
  previewOrder,
  cancelMyOrder,
  addTrackingEvent,
  getMyOrders,
  getOrderById,
  listAllOrders,
  updateOrderStatus,
  updatePaymentStatus,
} from "../controllers/order.controller";
import { protect, authorize } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import {
  createOrderSchema,
  previewOrderSchema,
  cancelOrderSchema,
  addTrackingSchema,
  updateOrderStatusSchema,
  updatePaymentStatusSchema,
} from "../validations/order.validation";

const router = Router();

router.use(protect); // Toàn bộ thao tác đơn hàng đều cần đăng nhập

router.post("/", validate(createOrderSchema), createOrder);
router.post("/preview", validate(previewOrderSchema), previewOrder);
router.get("/me", getMyOrders);
router.get("/:id", getOrderById);
router.patch("/:id/cancel", validate(cancelOrderSchema), cancelMyOrder);

// Route quản trị
router.get("/", authorize("admin"), listAllOrders);
router.patch("/:id/status", authorize("admin"), validate(updateOrderStatusSchema), updateOrderStatus);
router.patch("/:id/payment-status", authorize("admin"), validate(updatePaymentStatusSchema), updatePaymentStatus);
router.post("/:id/tracking", authorize("admin"), validate(addTrackingSchema), addTrackingEvent);

export default router;
