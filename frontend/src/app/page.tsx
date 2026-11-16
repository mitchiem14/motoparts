"use client";

import Link from "next/link";
import { Hero } from "@/components/home/Hero";
import { useCategories } from "@/hooks/useCategories";

export default function HomePage() {
  // Lấy danh mục THẬT từ Backend (kèm _id thật) thay vì dùng slug giả cứng trong code -
  // trước đây trang này dùng danh sách tĩnh với slug không tồn tại trong DB, khiến link
  // "/products?categoryId=<slug-giả>" gửi lên Backend một giá trị không phải ObjectId hợp lệ.
  const { data: categories, isLoading } = useCategories();

  return (
    <>
      <Hero />

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">
          Danh mục nổi bật
        </h2>

        {isLoading && (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-lg bg-asphalt-surface" />
            ))}
          </div>
        )}

        {!isLoading && (!categories || categories.length === 0) && (
          <p className="mt-6 text-sm text-ink-muted">
            Chưa có danh mục nào. Vào trang Admin để tạo danh mục đầu tiên nhé.
          </p>
        )}

        {categories && categories.length > 0 && (
          <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {categories.slice(0, 8).map((cat) => (
              <Link
                key={cat._id}
                href={`/products?categoryId=${cat._id}`}
                className="group rounded-lg border border-asphalt-border bg-asphalt-surface p-5 transition hover:border-ignition/60"
              >
                <p className="font-display text-lg font-semibold text-ink transition group-hover:text-ignition">
                  {cat.name}
                </p>
                <p className="mt-1 font-mono text-xs text-ink-faint">Xem sản phẩm →</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
