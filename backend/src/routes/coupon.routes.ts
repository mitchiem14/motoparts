import { Router } from "express";
import {
  listActiveCoupons,
  listAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} from "../controllers/coupon.controller";
import { protect, authorize } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createCouponSchema, updateCouponSchema } from "../validations/coupon.validation";

const router = Router();

router.get("/active", listActiveCoupons); // Công khai

router.use(protect, authorize("admin"));
router.get("/", listAllCoupons);
router.post("/", validate(createCouponSchema), createCoupon);
router.patch("/:id", validate(updateCouponSchema), updateCoupon);
router.delete("/:id", deleteCoupon);

export default router;
