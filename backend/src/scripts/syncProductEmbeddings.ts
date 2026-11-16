import mongoose from "mongoose";
import { env } from "../config/env";
import Product from "../models/Product.model";
import { syncProductEmbedding } from "../services/embedding.service";

/**
 * Script đồng bộ Vector Embedding cho toàn bộ sản phẩm CHƯA có embedding hoặc
 * đã bị đánh dấu lỗi thời (embeddingUpdatedAt = undefined, xem product.controller.ts).
 *
 * Chạy sau khi: (1) seed dữ liệu sản phẩm lần đầu, (2) Admin sửa hàng loạt sản phẩm,
 * hoặc (3) định kỳ qua cron job để đảm bảo Vector Search luôn phản ánh đúng dữ liệu mới nhất.
 *
 * Cách chạy: npx ts-node src/scripts/syncProductEmbeddings.ts
 */
async function main() {
  await mongoose.connect(env.mongoUri);
  console.log("[Sync Embedding] Đã kết nối MongoDB");

  const pendingProducts = await Product.find({
    isActive: true,
    $or: [{ embeddingUpdatedAt: { $exists: false } }, { embeddingUpdatedAt: null }],
  }).select("_id name");

  console.log(`[Sync Embedding] Tìm thấy ${pendingProducts.length} sản phẩm cần đồng bộ embedding`);

  let success = 0;
  let failed = 0;

  // Xử lý tuần tự (không Promise.all) để tránh vượt rate limit của OpenAI API
  for (const product of pendingProducts) {
    try {
      await syncProductEmbedding(String(product._id));
      success++;
      console.log(`  ✓ [${success}/${pendingProducts.length}] ${product.name}`);
    } catch (err: any) {
      failed++;
      console.error(`  ✗ Lỗi embed sản phẩm "${product.name}": ${err.message}`);
    }

    // Nghỉ nhẹ giữa các request để tránh bị giới hạn tốc độ (rate limit) từ OpenAI
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  console.log(`[Sync Embedding] Hoàn tất: ${success} thành công, ${failed} thất bại`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("[Sync Embedding] Lỗi nghiêm trọng:", err);
  process.exit(1);
});
