import mongoose from "mongoose";
import { env } from "../config/env";
import Coupon from "../models/Coupon.model";

/**
 * Script seed mã giảm giá mẫu để demo trang Khuyến mãi và ô nhập mã ở trang thanh toán.
 * An toàn chạy lại nhiều lần (upsert theo code, không ghi đè số lượt đã dùng).
 *
 * Cách chạy: npm run seed:coupons
 */
const day = 24 * 60 * 60 * 1000;
const COUPONS = [
  { code: "CHAOBAN10", description: "Giảm 10% cho đơn từ 300.000đ, tối đa 50.000đ", type: "percent", value: 10, minOrder: 300_000, maxDiscount: 50_000 },
  { code: "GIAM50K", description: "Giảm trực tiếp 50.000đ cho đơn từ 500.000đ", type: "fixed", value: 50_000, minOrder: 500_000 },
  { code: "FREESHIP", description: "Miễn phí vận chuyển cho đơn từ 200.000đ", type: "free_shipping", value: 0, minOrder: 200_000, endsAt: new Date(Date.now() + 90 * day) },
  { code: "VIP20", description: "Mã riêng: giảm 20% tối đa 200.000đ (số lượng có hạn)", type: "percent", value: 20, minOrder: 1_000_000, maxDiscount: 200_000, usageLimit: 50, isPublic: false },
];

async function main() {
  await mongoose.connect(env.mongoUri);
  for (const c of COUPONS) {
    await Coupon.updateOne({ code: c.code }, { $set: c }, { upsert: true });
    console.log(`  ✓ ${c.code}`);
  }
  console.log(`[Seed Coupons] Hoàn tất ${COUPONS.length} mã`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
