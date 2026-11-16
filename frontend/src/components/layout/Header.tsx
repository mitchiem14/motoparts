"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Search, ShoppingCart, LogOut, Wrench, Package } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/useCart";
import { api } from "@/lib/api";
import { Order } from "@/lib/types";
import { SearchBar } from "./SearchBar";

export function Header() {
  const { user, logout, isLoading } = useAuth();
  const { data: cart } = useCart();
  const cartCount = cart?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;

  // "Thông báo" đơn hàng mới cho Admin - dùng polling định kỳ (đơn giản, không cần WebSocket)
  // để đếm số đơn đang chờ xác nhận, hiển thị dạng badge trên nút Quản trị.
  const { data: pendingOrders } = useQuery({
    queryKey: ["admin-pending-orders-count"],
    queryFn: () => api.get<Order[]>("/orders?status=pending"),
    enabled: user?.role === "admin",
    refetchInterval: 20_000,
  });
  const pendingCount = pendingOrders?.length ?? 0;
  const [mobileSearch, setMobileSearch] = useState(false); // Ô tìm kiếm mở rộng trên màn hình nhỏ

  return (
    <header className="sticky top-0 z-40 border-b border-asphalt-border bg-asphalt/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="rounded-plate bg-ignition px-2 py-1 font-display text-xl font-bold uppercase tracking-wide text-asphalt">
            Moto
          </span>
          <span className="font-display text-xl font-bold uppercase tracking-wide text-ink">Parts AI</span>
        </Link>

        <nav className="hidden items-center gap-5 lg:flex">
          <Link href="/products" className="text-sm text-ink-muted transition hover:text-ignition">
            Tất cả phụ kiện
          </Link>
          <Link href="/promotions" className="text-sm text-ink-muted transition hover:text-ignition">
            Khuyến mãi
          </Link>
          <Link href="/policy" className="text-sm text-ink-muted transition hover:text-ignition">
            Chính sách
          </Link>
          <Link href="/support" className="text-sm text-ink-muted transition hover:text-ignition">
            Hỗ trợ
          </Link>
        </nav>

        {/* Ô tìm kiếm có gợi ý - hiện sẵn từ màn hình md trở lên */}
        <SearchBar className="hidden min-w-0 max-w-md flex-1 md:block" />

        <div className="ml-auto flex items-center gap-4 md:ml-0">
          {/* Màn hình nhỏ: bấm kính lúp để mở ô tìm kiếm ở hàng riêng bên dưới */}
          <button
            type="button"
            onClick={() => setMobileSearch((v) => !v)}
            aria-label="Tìm kiếm sản phẩm"
            className="text-ink-muted transition hover:text-ink md:hidden"
          >
            <Search size={20} />
          </button>

          {user && (
            <Link href="/orders" aria-label="Đơn hàng của tôi" className="text-ink-muted transition hover:text-ink">
              <Package size={20} />
            </Link>
          )}

          <Link href="/cart" aria-label="Giỏ hàng" className="relative text-ink-muted transition hover:text-ink">
            <ShoppingCart size={20} />
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-ignition px-1 font-mono text-[10px] font-bold text-asphalt">
                {cartCount}
              </span>
            )}
          </Link>

          {/* Chỉ admin mới thấy link Quản trị - đúng yêu cầu "admin đăng nhập vào trang chính
              nhưng có thêm phần quản lý sản phẩm" */}
          {user?.role === "admin" && (
            <Link
              href="/admin/dashboard"
              className="relative flex items-center gap-1.5 rounded-full border border-hazard/40 px-3 py-1 text-sm text-hazard transition hover:bg-hazard hover:text-asphalt"
              title={pendingCount > 0 ? `${pendingCount} đơn hàng đang chờ xác nhận` : "Quản trị"}
            >
              <Wrench size={14} />
              <span className="hidden sm:inline">Quản trị</span>
              {pendingCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-ignition px-1 font-mono text-[10px] font-bold text-asphalt">
                  {pendingCount}
                </span>
              )}
            </Link>
          )}

          {!isLoading && user && (
            <div className="flex items-center gap-2">
              <span className="hidden text-sm text-ink-muted sm:inline">Chào, {user.name}</span>
              <button
                onClick={() => logout()}
                aria-label="Đăng xuất"
                className="text-ink-muted transition hover:text-ink"
              >
                <LogOut size={20} />
              </button>
            </div>
          )}

          {!isLoading && !user && (
            <Link href="/login" className="text-sm text-ink-muted transition hover:text-ignition">
              Đăng nhập
            </Link>
          )}
        </div>
      </div>

      {mobileSearch && (
        <div className="border-t border-asphalt-border px-4 py-2 md:hidden">
          <SearchBar autoFocus onDone={() => setMobileSearch(false)} />
        </div>
      )}
    </header>
  );
}
