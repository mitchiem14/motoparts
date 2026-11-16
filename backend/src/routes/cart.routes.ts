import { Router } from "express";
import { getCart, addCartItem, updateCartItem, removeCartItem } from "../controllers/cart.controller";
import { protect } from "../middlewares/auth.middleware";
import { validate } from "../middlewares/validate.middleware";
import { addCartItemSchema } from "../validations/order.validation";

const router = Router();

// Toàn bộ route giỏ hàng đều yêu cầu đăng nhập
router.use(protect);

router.get("/", getCart);
router.post("/items", validate(addCartItemSchema), addCartItem);
router.patch("/items/:productId", updateCartItem);
router.delete("/items/:productId", removeCartItem);

export default router;
