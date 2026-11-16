/**
 * Nén và resize ảnh ngay trên trình duyệt trước khi upload lên server, giúp giảm đáng kể
 * dung lượng cần truyền qua 2 chặng (trình duyệt -> Backend -> Cloudinary), rút ngắn thời
 * gian chờ khi thêm ảnh sản phẩm. Dùng Canvas API có sẵn của trình duyệt - không cần thêm
 * thư viện ngoài.
 *
 * Cloudinary phía Backend đã tự resize ảnh về tối đa 1000x1000px (xem config/cloudinary.ts),
 * nên nén xuống 1280px chiều dài nhất ở đây không làm mất chất lượng hiển thị thực tế,
 * chỉ cắt bớt dung lượng thừa phải truyền qua mạng.
 */
export async function compressImage(file: File, maxDimension = 1280, quality = 0.8): Promise<File> {
  // Ảnh đã đủ nhỏ thì bỏ qua, tránh xử lý thừa không cần thiết
  if (file.size < 300 * 1024) return file;

  // Không phải ảnh (VD: lỡ chọn file khác) thì để nguyên, để Backend tự validate và báo lỗi rõ ràng
  if (!file.type.startsWith("image/")) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file; // Trình duyệt không hỗ trợ Canvas - dùng file gốc, không chặn luồng chính

    ctx.drawImage(bitmap, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob || blob.size >= file.size) return file; // Nén ra to hơn gốc thì thôi dùng bản gốc

    const newName = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], newName, { type: "image/jpeg" });
  } catch {
    // Nén thất bại vì bất kỳ lý do gì (ảnh lỗi, định dạng lạ...) - dùng file gốc,
    // để Backend/Cloudinary tự xử lý thay vì làm gián đoạn luồng thêm sản phẩm.
    return file;
  }
}
