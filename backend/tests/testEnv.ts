// File này được Jest nạp qua "setupFiles" - chạy TRƯỚC khi test framework được cài đặt
// và trước khi bất kỳ file test nào import "../src/app" (mà app.ts sẽ import config/env.ts).
// Nếu không set các biến này trước, config/env.ts sẽ throw lỗi "Thiếu biến môi trường bắt buộc".
process.env.NODE_ENV = "test";
process.env.MONGO_URI = "mongodb://127.0.0.1:27017/placeholder"; // Không thực sự dùng - kết nối thật do tests/dbHandler.ts quản lý
process.env.JWT_ACCESS_SECRET = "test-access-secret-khong-dung-that";
process.env.JWT_ACCESS_EXPIRES = "15m";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-khong-dung-that";
process.env.JWT_REFRESH_EXPIRES = "7d";
process.env.CLIENT_URL = "http://localhost:3000";
