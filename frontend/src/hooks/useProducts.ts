import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Product, ProductFilters } from "@/lib/types";

function buildQueryString(filters: ProductFilters): string {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "" && value !== null) params.set(key, String(value));
  });
  return params.toString();
}

export function useProducts(filters: ProductFilters) {
  return useQuery({
    // queryKey chứa toàn bộ filters -> tự động refetch mỗi khi người dùng đổi bộ lọc
    queryKey: ["products", filters],
    queryFn: () => api.get<Product[]>(`/products?${buildQueryString(filters)}`),
    placeholderData: (previous) => previous, // Giữ danh sách cũ hiển thị trong lúc load kết quả lọc mới, tránh giật layout
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: ["product", id],
    queryFn: () => api.get<Product>(`/products/${id}`),
    enabled: !!id,
  });
}
