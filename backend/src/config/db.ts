import mongoose from "mongoose";
import { env } from "./env";

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(env.mongoUri);
    console.log(`[MongoDB] Kết nối thành công tới database: ${mongoose.connection.name}`);
  } catch (error) {
    console.error("[MongoDB] Kết nối thất bại:", error);
    process.exit(1);
  }
}
