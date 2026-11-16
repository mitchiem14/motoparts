import { Product } from "@/lib/types";
import { ProductCard } from "./ProductCard";

export function ProductGrid({ products, isLoading }: { products?: Product[]; isLoading: boolean }) {
  if (isLoading && !products) {
    return (
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-[3/4] animate-pulse rounded-lg bg-asphalt-surface" />
        ))}
      </div>
    );
  }

  if (!products || products.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-asphalt-border py-20 text-center">
        <p className="font-display text-xl font-semibold text-ink">Không tìm thấy phụ kiện phù hợp</p>
        <p className="mt-2 max-w-sm text-sm text-ink-muted">
          Thử nới rộng bộ lọc, hoặc hỏi trực tiếp trợ lý AI ở góc màn hình để được gợi ý sản phẩm gần đúng nhất.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {products.map((product) => (
        <ProductCard key={product._id} product={product} />
      ))}
    </div>
  );
}
