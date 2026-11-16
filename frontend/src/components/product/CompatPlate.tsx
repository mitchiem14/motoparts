import { CompatibleBike } from "@/lib/types";

/**
 * "Biển số tương thích" - chi tiết thiết kế xuyên suốt toàn bộ giao diện.
 * Mô phỏng hình dáng biển số xe máy Việt Nam (nền vàng/trắng, viền đen, chữ đậm)
 * để hiển thị trực quan dòng xe mà sản phẩm tương thích - đây chính là trường dữ liệu
 * `compatible_bikes` (Phần 2), nên thiết kế này gắn thẳng với nội dung, không phải trang trí.
 */
export function CompatPlate({ bike, size = "sm" }: { bike: CompatibleBike; size?: "sm" | "lg" }) {
  const sizeClasses = size === "lg" ? "px-3 py-1.5 text-sm" : "px-2 py-0.5 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-plate border-2 border-asphalt bg-hazard font-mono font-bold uppercase tracking-tight text-asphalt ${sizeClasses}`}
      title={`Tương thích: ${bike.brand} ${bike.model}`}
    >
      {bike.brand} {bike.model}
    </span>
  );
}
