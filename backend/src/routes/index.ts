import { Router } from "express";
import authRoutes from "./auth.routes";
import productRoutes from "./product.routes";
import categoryRoutes from "./category.routes";
import cartRoutes from "./cart.routes";
import orderRoutes from "./order.routes";
import chatRoutes from "./chat.routes";
import adminRoutes from "./admin.routes";
import couponRoutes from "./coupon.routes";
import returnRoutes from "./return.routes";
import supportRoutes from "./support.routes";
import storeRoutes from "./store.routes";
import reviewRoutes from "./review.routes";

const router = Router();

router.use("/auth", authRoutes);
router.use("/products", productRoutes);
router.use("/categories", categoryRoutes);
router.use("/cart", cartRoutes);
router.use("/orders", orderRoutes);
router.use("/chat", chatRoutes);
router.use("/admin", adminRoutes);
router.use("/coupons", couponRoutes);
router.use("/returns", returnRoutes);
router.use("/support", supportRoutes);
router.use("/store", storeRoutes);
router.use("/reviews", reviewRoutes);

export default router;
