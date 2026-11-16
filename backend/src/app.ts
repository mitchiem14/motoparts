import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import apiRouter from "./routes";
import { notFoundMiddleware, errorMiddleware } from "./middlewares/error.middleware";
import { env } from "./config/env";

const app = express();

// ----- Middleware toàn cục -----
app.use(cors({ origin: env.clientUrl, credentials: true })); // credentials: true để gửi/nhận cookie refreshToken
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (env.nodeEnv === "development") app.use(morgan("dev"));

// ----- Health check -----
app.get("/health", (req, res) => res.json({ success: true, message: "Server đang hoạt động" }));

// ----- API routes -----
app.use("/api", apiRouter);

// ----- Xử lý lỗi (luôn đặt SAU CÙNG) -----
app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
