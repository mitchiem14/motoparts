import { MongoMemoryReplSet } from "mongodb-memory-server";
import mongoose from "mongoose";

let replSet: MongoMemoryReplSet;

/**
 * Khởi động 1 MongoDB Replica Set ảo trong bộ nhớ (KHÔNG cần cài MongoDB thật trên máy).
 * Dùng Replica Set (thay vì instance đơn) vì order.controller.ts (Phần 3) dùng
 * mongoose.startSession() + transaction, mà Transaction CHỈ chạy được trên Replica Set.
 */
export async function connectTestDB() {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  const uri = replSet.getUri();
  await mongoose.connect(uri);
}

// Xóa sạch dữ liệu giữa các test case để đảm bảo test độc lập, không ảnh hưởng lẫn nhau
export async function clearTestDB() {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}

export async function closeTestDB() {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await replSet.stop();
}
