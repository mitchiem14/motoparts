import Image from "next/image";
import Link from "next/link";
import { Star, Gift } from "lucide-react";
import { Product } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { CompatPlate } from "./CompatPlate";

export function ProductCard({ product }: { product: Product }) {
  const hasSale = !!product.salePrice && product.salePrice < product.price;

  return (
    <Link
      href={`/products/${product._id}`}
      className="group flex flex-col overflow-hidden rounded-lg border border-asphalt-border bg-asphalt-surface transition hover:border-ignition/60"
    >
      <div className="relative aspect-square overflow-hidden bg-asphalt-raised">
        {product.images[0] ? (
          <Image
            src={product.images[0]}
            alt={product.name}
            fill
            className="object-cover transition duration-300 group-hover:scale-110"
            sizes="(max-width: 640px) 50vw, 25vw"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-ink-faint">Chưa có ảnh</div>
        )}
        {hasSale && (
          <span className="absolute left-2 top-2 rounded bg-ignition px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-asphalt">
            Giảm giá
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <p className="line-clamp-2 text-sm font-medium text-ink">{product.name}</p>

        {product.gift && (
          <p className="flex items-start gap-1 text-xs text-hazard">
            <Gift size={12} className="mt-0.5 shrink-0" />
            <span className="line-clamp-1">{product.gift}</span>
          </p>
        )}

        {/* Dùng ?? [] phòng trường hợp API trả về thiếu field này (VD: dữ liệu nhập tay
            trực tiếp trong DB không qua form) - tránh crash trắng trang toàn bộ danh sách. */}
        <div className="flex flex-wrap gap-1">
          {(product.compatible_bikes ?? []).slice(0, 2).map((bike, i) => (
            <CompatPlate key={i} bike={bike} />
          ))}
          {(product.compatible_bikes?.length ?? 0) > 2 && (
            <span className="self-center font-mono text-[10px] text-ink-faint">
              +{product.compatible_bikes.length - 2}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-end justify-between pt-1">
          <div>
            <p className="font-display text-lg font-bold text-ignition">
              {formatPrice(hasSale ? product.salePrice! : product.price)}
            </p>
            {hasSale && (
              <p className="text-xs text-ink-faint line-through">{formatPrice(product.price)}</p>
            )}
          </div>
          {product.ratingAverage > 0 && (
            <div className="flex items-center gap-0.5 text-xs text-ink-muted">
              <Star size={12} className="fill-hazard text-hazard" />
              {product.ratingAverage.toFixed(1)}
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}
