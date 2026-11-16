"use client";

import { useParams } from "next/navigation";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { ProductForm } from "@/components/admin/ProductForm";
import { useProduct } from "@/hooks/useProducts";

function EditProductContent() {
  const params = useParams<{ id: string }>();
  const { data: product, isLoading, isError } = useProduct(params.id);

  if (isLoading) return <p className="text-ink-muted">Đang tải dữ liệu sản phẩm...</p>;
  if (isError || !product) return <p className="text-red-400">Không tìm thấy sản phẩm này.</p>;

  return <ProductForm initialProduct={product} />;
}

export default function EditProductPage() {
  return (
    <AdminGuard>
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 font-display text-2xl font-bold uppercase tracking-wide text-ink">
          Sửa sản phẩm
        </h1>
        <EditProductContent />
      </div>
    </AdminGuard>
  );
}
