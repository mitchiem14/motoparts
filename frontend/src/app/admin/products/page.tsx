"use client";

import Link from "next/link";
import Image from "next/image";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { Product } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { AdminGuard } from "@/components/admin/AdminGuard";

import { AdminNav } from "@/components/admin/AdminNav";

function AdminProductsContent() {
  const queryClient = useQueryClient();

  const { data: products, isLoading } = useQuery({
    queryKey: ["admin-products"],
    queryFn: () => api.get<Product[]>("/products?limit=100"),
  });

  const deleteMutation = useMutation({
    // DELETE /api/products/:id - Backend chỉ soft-delete (set isActive: false), không xóa
    // cứng khỏi MongoDB, để giữ toàn vẹn dữ liệu cho các đơn hàng cũ đã tham chiếu sản phẩm này.
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-products"] }),
  });

  function handleDelete(id: string, name: string) {
    if (confirm(`Ẩn sản phẩm "${name}" khỏi cửa hàng? (có thể khôi phục qua database nếu cần)`)) {
      deleteMutation.mutate(id);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Quản trị</h1>
      <AdminNav />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">{products?.length ?? 0} sản phẩm đang hoạt động</p>
        <Link
          href="/admin/products/new"
          className="flex items-center gap-1.5 rounded-full bg-ignition px-4 py-2 text-sm font-display font-bold uppercase tracking-wide text-asphalt transition hover:bg-ignition-hover"
        >
          <Plus size={16} /> Thêm sản phẩm
        </Link>
      </div>

      {isLoading && <p className="text-ink-muted">Đang tải...</p>}

      {!isLoading && (!products || products.length === 0) && (
        <div className="rounded-lg border border-dashed border-asphalt-border py-16 text-center">
          <p className="text-ink-muted">Chưa có sản phẩm nào.</p>
          <Link href="/admin/products/new" className="mt-2 inline-block text-ignition hover:underline">
            Thêm sản phẩm đầu tiên →
          </Link>
        </div>
      )}

      {products && products.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-asphalt-border">
          <table className="w-full text-sm">
            <thead className="bg-asphalt-raised text-left text-ink-muted">
              <tr>
                <th className="p-3 font-medium">Sản phẩm</th>
                <th className="p-3 font-medium">SKU</th>
                <th className="p-3 font-medium">Giá</th>
                <th className="p-3 font-medium">Tồn kho</th>
                <th className="p-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p._id} className="border-t border-asphalt-border">
                  <td className="p-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-asphalt-raised">
                        {p.images[0] && (
                          <Image src={p.images[0]} alt={p.name} fill className="object-cover" sizes="40px" />
                        )}
                      </div>
                      <span className="line-clamp-1 text-ink">{p.name}</span>
                    </div>
                  </td>
                  <td className="p-3 font-mono text-xs text-ink-muted">{p.sku}</td>
                  <td className="p-3 text-ignition">{formatPrice(p.salePrice || p.price)}</td>
                  <td className="p-3 text-ink-muted">{p.stock}</td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      <Link
                        href={`/admin/products/${p._id}/edit`}
                        aria-label={`Sửa ${p.name}`}
                        className="rounded p-1.5 text-ink-muted transition hover:bg-asphalt-raised hover:text-ink"
                      >
                        <Pencil size={16} />
                      </Link>
                      <button
                        onClick={() => handleDelete(p._id, p.name)}
                        aria-label={`Xóa ${p.name}`}
                        className="rounded p-1.5 text-ink-muted transition hover:bg-asphalt-raised hover:text-red-400"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminProductsPage() {
  return (
    <AdminGuard>
      <AdminProductsContent />
    </AdminGuard>
  );
}
