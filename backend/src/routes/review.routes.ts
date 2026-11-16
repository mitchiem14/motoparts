import { Router } from "express";
import {
  listProductReviews,
  getMyReviewStatus,
  createReview,
  updateReview,
  deleteReview,
} from "../controllers/review.controller";
import { protect } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createReviewSchema, updateReviewSchema } from "../validations/review.validation";

const router = Router();

router.get("/product/:productId", listProductReviews); // Công khai
router.get("/product/:productId/mine", protect, getMyReviewStatus);
router.post("/product/:productId", protect, validate(createReviewSchema), createReview);
router.patch("/:id", protect, validate(updateReviewSchema), updateReview);
router.delete("/:id", protect, deleteReview);

export default router;
