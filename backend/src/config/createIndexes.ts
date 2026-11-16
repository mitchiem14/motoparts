import mongoose from "mongoose";
import fs from "fs";
import path from "path";
import Product from "../models/Product.model";
import { env } from "./env"; // Import này QUAN TRỌNG: env.ts gọi dotenv.config() để đọc file .env,
                              // nếu thiếu import này process.env.MONGO_URI sẽ luôn rỗng dù .env đã điền đúng.

/**
 * Script này thực hiện 2 việc:
 * 1. Đồng bộ các index thường (text index, compound index) đã khai báo
 *    trong Schema bằng Mongoose - gọi bằng syncIndexes().
 * 2. Tạo Vector Search Index bằng MongoDB Driver (createSearchIndex) -
 *    CHỈ hoạt động với MongoDB Atlas (không chạy được trên MongoDB local
 *    community edition vì Vector Search là tính năng riêng của Atlas).
 *
 * Cách chạy: npm run seed:index
 */
async function main() {
  await mongoose.connect(env.mongoUri);
  console.log("Đã kết nối MongoDB Atlas");

  // --- 1. Đồng bộ text index & compound index khai báo trong Product.model.ts ---
  await Product.syncIndexes();
  console.log("Đã đồng bộ Text Index & Compound Index cho collection products");

  // --- 2. Tạo Vector Search Index từ file cấu hình JSON ---
  const indexConfig = JSON.parse(
    fs.readFileSync(path.join(__dirname, "vectorSearchIndex.json"), "utf-8")
  );

  const collection = mongoose.connection.collection("products");

  try {
    await collection.createSearchIndex(indexConfig);
    console.log(`Đã tạo Vector Search Index: ${indexConfig.name}`);
  } catch (err: any) {
    // Nếu index đã tồn tại, MongoDB sẽ trả lỗi - bỏ qua và log thông báo
    if (err?.codeName === "IndexAlreadyExists") {
      console.log("Vector Search Index đã tồn tại, bỏ qua.");
    } else {
      console.error("Lỗi khi tạo Vector Search Index:", err.message);
    }
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
