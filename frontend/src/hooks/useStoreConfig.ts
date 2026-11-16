import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { StoreConfig } from "@/lib/types";

// Giá trị dự phòng hiển thị tạm trong lúc chờ API (hoặc khi API lỗi). Số thật luôn lấy từ backend
// (config/policy.ts) để chữ trên website không lệch với hành vi hệ thống.
export const DEFAULT_STORE_CONFIG: StoreConfig = {
  shippingFee: 30000,
  returnWindowDays: 7,
  customerCancellableStatuses: ["pending", "confirmed"],
  giftRules: [
    { minOrder: 1_000_000, gift: "Móc khóa MotoParts + khăn lau microfiber" },
    { minOrder: 2_000_000, gift: "Bộ dụng cụ sửa xe mini 12 món" },
  ],
  contact: {
    hotline: "1900 6868",
    email: "hotro@motoparts.vn",
    zalo: "0901 234 567",
    workingHours: "8:00 - 21:00, tất cả các ngày trong tuần",
    address: "123 Nguyễn Văn Linh, Quận 7, TP. Hồ Chí Minh",
  },
};

export function useStoreConfig(): StoreConfig {
  const { data } = useQuery({
    queryKey: ["store-config"],
    queryFn: () => api.get<StoreConfig>("/store/config"),
    staleTime: 10 * 60 * 1000,
  });
  return data ?? DEFAULT_STORE_CONFIG;
}
