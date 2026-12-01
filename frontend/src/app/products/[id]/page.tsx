"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ShoppingCart, Zap, Minus, Plus, ArrowLeft, Gift, RotateCcw, XCircle } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useProduct } from "@/hooks/useProducts";
import { useAuth } from "@/contexts/AuthContext";
import { api, ApiRequestError } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { CompatPlate } from "@/components/product/CompatPlate";
import { ImageMagnifier } from "@/components/product/ImageMagnifier";
import { ReviewSection, StarRating } from "@/components/product/ReviewSection";
import { useStoreConfig } from "@/hooks/useStoreConfig";

export default function ProductDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { data: product, isLoading, isError } = useProduct(params.id);
  const store = useStoreConfig();
  const queryClient = useQueryClient();

  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const addToCartMutation = useMutation({
    mutationFn: () => api.post("/cart/items", { productId: product!._id, quantity }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cart"] });
      setFeedback({ type: "success", text: "Đã thêm vào giỏ hàng!" });
    },
    onError: (err) =>
      setFeedback({
        type: "error",
        text: err instanceof ApiRequestError ? err.message : "Không thêm được vào giỏ hàng",
      }),
  });

  // Mua ngay: thêm sản phẩm vào giỏ rồi chuyển thẳng sang trang thanh toán.
  // Phải làm mới cache giỏ hàng TRƯỚC khi chuyển trang, nếu không trang checkout sẽ đọc giỏ cũ (staleTime 10s).
  const buyNowMutation = useMutation({
    mutationFn: () => api.post("/cart/items", { productId: product!._id, quantity }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["cart"] });
      router.push("/checkout");
    },
    onError: (err) =>
      setFeedback({
        type: "error",
        text: err instanceof ApiRequestError ? err.message : "Không thể mua ngay, vui lòng thử lại",
      }),
  });

  if (isLoading) {
    return <div className="mx-auto max-w-6xl px-4 py-16 text-center text-ink-muted">Đang tải...</div>;
  }

  if (isError || !product) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p className="text-ink-muted">Không tìm thấy sản phẩm này, có thể đã bị ẩn hoặc xóa.</p>
        <Link href="/products" className="mt-3 inline-block text-ignition hover:underline">
          ← Quay lại danh sách sản phẩm
        </Link>
      </div>
    );
  }

  const hasSale = !!product.salePrice && product.salePrice < product.price;
  const displayPrice = hasSale ? product.salePrice! : product.price;
  const outOfStock = product.stock <= 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <button
        onClick={() => router.back()}
        className="mb-6 flex items-center gap-1.5 text-sm text-ink-muted transition hover:text-ink"
      >
        <ArrowLeft size={16} /> Quay lại
      </button>

      <div className="grid gap-10 lg:grid-cols-2">
        {/* ----- Gallery ảnh ----- */}
        <div>
          {product.images.length > 0 ? (
            <ImageMagnifier src={product.images[activeImage]} alt={product.name} priority>
              {hasSale && (
                <span className="absolute left-3 top-3 rounded bg-ignition px-2 py-1 font-mono text-xs font-bold uppercase text-asphalt">
                  Giảm giá
                </span>
              )}
            </ImageMagnifier>
          ) : (
            <div className="flex aspect-square items-center justify-center rounded-lg border border-asphalt-border bg-asphalt-surface text-ink-faint">
              Chưa có ảnh
            </div>
          )}

          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {product.images.map((img, i) => (
                <button
                  key={img}
                  onClick={() => setActiveImage(i)}
                  className={`relative h-16 w-16 shrink-0 overflow-hidden rounded border-2 transition ${
                    activeImage === i ? "border-ignition" : "border-asphalt-border opacity-70 hover:opacity-100"
                  }`}
                >
                  <Image src={img} alt="" fill className="object-cover" sizes="64px" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ----- Thông tin sản phẩm ----- */}
        <div>
          <p className="font-mono text-xs uppercase tracking-wide text-ink-faint">
            {product.brand} · SKU: {product.sku}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-ink">{product.name}</h1>

          {product.ratingAverage > 0 && (
            <a href="#reviews" className="mt-2 flex items-center gap-2 text-sm text-ink-muted hover:text-ink">
              <StarRating value={product.ratingAverage} size={14} />
              {product.ratingAverage.toFixed(1)}
              {!!product.ratingCount && <span className="text-xs text-ink-faint">({product.ratingCount} đánh giá)</span>}
            </a>
          )}

          <div className="mt-4 flex items-baseline gap-3">
            <span className="font-display text-3xl font-bold text-ignition">{formatPrice(displayPrice)}</span>
            {hasSale && <span className="text-ink-faint line-through">{formatPrice(product.price)}</span>}
          </div>

          <p className={`mt-1 text-sm ${outOfStock ? "text-red-400" : "text-ink-muted"}`}>
            {outOfStock ? "Hết hàng" : `Còn ${product.stock} sản phẩm`}
          </p>

          {/* Quà tặng kèm và chính sách tóm tắt - khách thấy ngay trước khi quyết định mua */}
          {product.gift && (
            <div className="mt-4 flex items-start gap-2 rounded-lg border border-hazard/40 bg-hazard/10 p-3">
              <Gift size={18} className="mt-0.5 shrink-0 text-hazard" />
              <div>
                <p className="text-sm font-semibold text-hazard">Quà tặng kèm</p>
                <p className="text-sm text-ink">{product.gift}</p>
              </div>
            </div>
          )}

          {/* Dòng xe tương thích - dữ liệu cốt lõi của đề tài */}
          <div className="mt-5">
            <p className="mb-2 font-mono text-xs uppercase tracking-widest text-ink-faint">Tương thích với</p>
            <div className="flex flex-wrap gap-1.5">
              {product.compatible_bikes.map((bike, i) => (
                <CompatPlate key={i} bike={bike} size="lg" />
              ))}
            </div>
          </div>

          {product.description && (
            <div className="mt-6">
              <p className="mb-1 font-mono text-xs uppercase tracking-widest text-ink-faint">Mô tả</p>
              <p className="whitespace-pre-line text-sm leading-relaxed text-ink-muted">{product.description}</p>
            </div>
          )}

          {/* ----- Thêm vào giỏ hàng ----- */}
          <div className="mt-8 border-t border-asphalt-border pt-6">
            {!user ? (
              <Link
                href="/login"
                className="inline-block rounded-full bg-ignition px-6 py-2.5 font-display font-bold uppercase tracking-wide text-asphalt transition hover:bg-ignition-hover"
              >
                Đăng nhập để mua hàng
              </Link>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center rounded-full border border-asphalt-border">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Giảm số lượng"
                    className="p-2.5 text-ink-muted hover:text-ink"
                  >
                    <Minus size={16} />
                  </button>
                  <span className="w-8 text-center text-sm text-ink">{quantity}</span>
                  <button
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    aria-label="Tăng số lượng"
                    className="p-2.5 text-ink-muted hover:text-ink"
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <button
                  onClick={() => {
                    setFeedback(null);
                    addToCartMutation.mutate();
                  }}
                  disabled={outOfStock || addToCartMutation.isPending || buyNowMutation.isPending}
                  className="flex items-center gap-2 rounded-full border-2 border-ignition px-6 py-2 font-display font-bold uppercase tracking-wide text-ignition transition hover:bg-ignition/10 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ShoppingCart size={18} />
                  {addToCartMutation.isPending ? "Đang thêm..." : "Thêm vào giỏ"}
                </button>

                <button
                  onClick={() => {
                    setFeedback(null);
                    buyNowMutation.mutate();
                  }}
                  disabled={outOfStock || addToCartMutation.isPending || buyNowMutation.isPending}
                  className="flex items-center gap-2 rounded-full bg-ignition px-6 py-2.5 font-display font-bold uppercase tracking-wide text-asphalt transition hover:bg-ignition-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Zap size={18} />
                  {buyNowMutation.isPending ? "Đang xử lý..." : "Mua ngay"}
                </button>
              </div>
            )}

            <ul className="mt-5 space-y-1.5 text-xs text-ink-muted">
              <li className="flex items-center gap-2">
                <RotateCcw size={14} className="shrink-0 text-ignition" />
                Đổi trả trong {store.returnWindowDays} ngày nếu hàng lỗi, giao sai hoặc hư hỏng khi vận chuyển.{" "}
                <Link href="/policy/doi-tra" className="text-ignition hover:underline">
                  Chi tiết
                </Link>
              </li>
              <li className="flex items-center gap-2">
                <XCircle size={14} className="shrink-0 text-ignition" />
                Được hủy đơn miễn phí trước khi đơn được bàn giao vận chuyển.{" "}
                <Link href="/policy/huy-don" className="text-ignition hover:underline">
                  Chi tiết
                </Link>
              </li>
            </ul>

            {feedback && (
              <p className={`mt-3 text-sm ${feedback.type === "success" ? "text-green-400" : "text-red-400"}`}>
                {feedback.text}
              </p>
            )}
          </div>
        </div>
      </div>

      <ReviewSection productId={product._id} />
    </div>
  );
}
