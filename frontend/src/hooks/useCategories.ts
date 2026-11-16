import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Category } from "@/lib/types";

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<Category[]>("/categories"),
    staleTime: 5 * 60 * 1000, // Danh mục ít thay đổi - cache 5 phút để giảm gọi API thừa
  });
}
