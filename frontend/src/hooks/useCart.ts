import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Cart } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";

export function useCart() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ["cart"],
    queryFn: () => api.get<Cart>("/cart"),
    enabled: !!user, // Khách vãng lai chưa đăng nhập thì không gọi API giỏ hàng
    staleTime: 10 * 1000,
  });
}
