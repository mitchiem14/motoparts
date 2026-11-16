import multer from "multer";
import { productImageStorage } from "../config/cloudinary";

// Giới hạn 5MB/ảnh, tối đa 6 ảnh/lần upload - phù hợp cho 1 sản phẩm phụ kiện
export const uploadProductImages = multer({
  storage: productImageStorage,
  limits: { fileSize: 5 * 1024 * 1024, files: 6 },
}).array("images", 6);
