"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useCart } from "@/hooks/useCart";
import { api } from "@/lib/api";
import { formatPrice } from "@/lib/utils";

export default function CartPage() {
  const { user } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: cart, isLoading } = useCart();

  const updateQtyMutation = useMutation({
    mutationFn: ({ productId, quantity }: { productId: string; quantity: number }) =>
      api.patch(`/cart/items/${productId}`, { quantity }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
  });

  const removeMutation = useMutation({
    mutationFn: (productId: string) => api.delete(`/cart/items/${productId}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cart"] }),
  });

  // Khách vãng lai chưa đăng nhập - không ép chuyển trang, chỉ mời đăng nhập để giữ trải nghiệm nhẹ nhàng
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShoppingBag size={40} className="mx-auto mb-3 text-ink-faint" />
        <p className="text-ink-muted">Đăng nhập để xem giỏ hàng của bạn.</p>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-full bg-ignition px-6 py-2.5 font-display font-bold uppercase tracking-wide text-asphalt hover:bg-ignition-hover"
        >
          Đăng nhập
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return <div className="mx-auto max-w-3xl px-4 py-16 text-center text-ink-muted">Đang tải...</div>;
  }

  const items = cart?.items ?? [];

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShoppingBag size={40} className="mx-auto mb-3 text-ink-faint" />
        <p className="text-ink-muted">Giỏ hàng của bạn đang trống.</p>
        <Link href="/products" className="mt-4 inline-block text-ignition hover:underline">
          Khám phá phụ kiện ngay →
        </Link>
      </div>
    );
  }

  const itemsPrice = items.reduce(
    (sum, item) => sum + (item.product.salePrice || item.product.price) * item.quantity,
    0
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 font-display text-3xl font-bold uppercase tracking-wide text-ink">Giỏ hàng</h1>

      <div className="flex flex-col gap-3">
        {items.map((item) => {
          const price = item.product.salePrice || item.product.price;
          const isRemoving = removeMutation.isPending && removeMutation.variables === item.product._id;

          return (
            <div
              key={item.product._id}
              className="flex items-center gap-4 rounded-lg border border-asphalt-border bg-asphalt-surface p-3"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded bg-asphalt-raised">
                {item.product.images[0] && (
                  <Image src={item.product.images[0]} alt={item.product.name} fill className="object-cover" sizes="64px" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <Link href={`/products/${item.product._id}`} className="line-clamp-1 text-sm text-ink hover:text-ignition">
                  {item.product.name}
                </Link>
                <p className="mt-0.5 font-display text-base font-bold text-ignition">{formatPrice(price)}</p>
              </div>

              <div className="flex items-center rounded-full border border-asphalt-border">
                <button
                  onClick={() =>
                    updateQtyMutation.mutate({ productId: item.product._id, quantity: item.quantity - 1 })
                  }
                  aria-label="Giảm số lượng"
                  className="p-2 text-ink-muted hover:text-ink"
                >
                  <Minus size={14} />
                </button>
                <span className="w-7 text-center text-sm text-ink">{item.quantity}</span>
                <button
                  onClick={() =>
                    updateQtyMutation.mutate({
                      productId: item.product._id,
                      quantity: Math.min(item.product.stock, item.quantity + 1),
                    })
                  }
                  aria-label="Tăng số lượng"
                  className="p-2 text-ink-muted hover:text-ink"
                >
                  <Plus size={14} />
                </button>
              </div>

              <p className="w-24 shrink-0 text-right text-sm text-ink-muted">{formatPrice(price * item.quantity)}</p>

              <button
                onClick={() => removeMutation.mutate(item.product._id)}
                disabled={isRemoving}
                aria-label={`Xóa ${item.product.name}`}
                className="shrink-0 rounded p-2 text-ink-faint transition hover:text-red-400 disabled:opacity-40"
              >
                <Trash2 size={16} />
              </button>
            </div>
          );
        })}
      </div>

      <div className="mt-8 flex flex-col items-end gap-2 border-t border-asphalt-border pt-6">
        <div className="flex w-full max-w-xs justify-between text-sm text-ink-muted">
          <span>Tạm tính</span>
          <span>{formatPrice(itemsPrice)}</span>
        </div>
        <p className="max-w-xs text-right text-xs text-ink-faint">Phí ship sẽ được tính ở bước thanh toán</p>

        <button
          onClick={() => router.push("/checkout")}
          className="mt-3 rounded-full bg-ignition px-8 py-3 font-display font-bold uppercase tracking-wide text-asphalt transition hover:bg-ignition-hover"
        >
          Tiến hành đặt hàng
        </button>
      </div>
    </div>
  );
}
