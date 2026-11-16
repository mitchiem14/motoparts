import { v2 as cloudinary } from "cloudinary";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import { env } from "./env";

cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
});

// Storage engine để Multer upload thẳng lên Cloudinary, không lưu tạm trên server
export const productImageStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "motobike-shop/products",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
    transformation: [{ width: 1000, height: 1000, crop: "limit", quality: "auto" }],
  } as any,
});

export default cloudinary;
