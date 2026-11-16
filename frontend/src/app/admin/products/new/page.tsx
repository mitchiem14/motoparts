"use client";

import { AdminGuard } from "@/components/admin/AdminGuard";
import { ProductForm } from "@/components/admin/ProductForm";

export default function NewProductPage() {
  return (
    <AdminGuard>
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <h1 className="mb-6 font-display text-2xl font-bold uppercase tracking-wide text-ink">
          Thêm sản phẩm mới
        </h1>
        <ProductForm />
      </div>
    </AdminGuard>
  );
}
