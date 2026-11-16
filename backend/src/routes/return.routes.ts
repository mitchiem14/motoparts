import { Router } from "express";
import {
  createReturnRequest,
  getMyReturnRequests,
  listAllReturnRequests,
  updateReturnRequest,
} from "../controllers/return.controller";
import { protect, authorize } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { createReturnSchema, updateReturnSchema } from "../validations/return.validation";

const router = Router();

router.use(protect);

router.post("/", validate(createReturnSchema), createReturnRequest);
router.get("/me", getMyReturnRequests);

router.get("/", authorize("admin"), listAllReturnRequests);
router.patch("/:id", authorize("admin"), validate(updateReturnSchema), updateReturnRequest);

export default router;
