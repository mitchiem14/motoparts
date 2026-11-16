"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { useProducts } from "@/hooks/useProducts";
import { FilterSidebar } from "@/components/product/FilterSidebar";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductFilters } from "@/lib/types";

// useSearchParams() bắt buộc phải nằm trong <Suspense> ở Next.js App Router
// (nếu không, Next không thể prerender static shell của trang này).
export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">Đang tải...</div>}>
      <ProductsContent />
    </Suspense>
  );
}

function ProductsContent() {
  const searchParams = useSearchParams();

  // Cho phép vào trang kèm sẵn bộ lọc qua URL, VD: /products?bikeBrand=Yamaha&bikeModel=Exciter+155
  // (dùng khi bấm từ QuickBikePicker ở trang chủ hoặc từ link do AI Chatbot gợi ý)
  const [filters, setFilters] = useState<ProductFilters>({
    bikeBrand: searchParams.get("bikeBrand") || undefined,
    bikeModel: searchParams.get("bikeModel") || undefined,
    categoryId: searchParams.get("categoryId") || undefined,
    search: searchParams.get("search") || undefined,
    onSale: searchParams.get("onSale") === "true" || undefined,
    page: 1,
    limit: 20,
  });

  // Ô tìm kiếm trên Header điều hướng tới /products?search=... NGAY CẢ khi đang ở trang này,
  // lúc đó component không mount lại nên state khởi tạo ở trên không tự cập nhật -> đồng bộ lại ở đây.
  const urlSearch = searchParams.get("search") || undefined;
  const urlOnSale = searchParams.get("onSale") === "true" || undefined;
  useEffect(() => {
    setFilters((prev) => ({ ...prev, search: urlSearch, onSale: urlOnSale, page: 1 }));
  }, [urlSearch, urlOnSale]);

  const { data: products, isFetching } = useProducts(filters);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">
          {filters.search
            ? `Kết quả cho "${filters.search}"`
            : filters.onSale
              ? "Sản phẩm đang giảm giá"
              : filters.bikeModel
                ? `Phụ kiện cho ${filters.bikeBrand} ${filters.bikeModel}`
                : "Tất cả phụ kiện"}
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          {products ? `${products.length} sản phẩm phù hợp` : "Đang tải..."}
        </p>
        {(filters.search || filters.onSale) && (
          <Link
            href="/products"
            className="mt-2 inline-flex items-center gap-1 rounded-full border border-asphalt-border px-3 py-1 text-xs text-ink-muted transition hover:border-ignition hover:text-ink"
          >
            <X size={12} /> Xóa {filters.search ? "từ khóa tìm kiếm" : "bộ lọc giảm giá"}
          </Link>
        )}
      </div>

      <div className="flex flex-col gap-8 sm:flex-row">
        <FilterSidebar filters={filters} onChange={setFilters} />
        <div className="flex-1">
          <ProductGrid products={products} isLoading={isFetching} />
        </div>
      </div>
    </div>
  );
}
