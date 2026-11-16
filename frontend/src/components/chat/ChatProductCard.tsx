import Image from "next/image";
import Link from "next/link";
import { RecommendedProduct } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { CompatPlate } from "@/components/product/CompatPlate";

export function ChatProductCard({ product }: { product: RecommendedProduct }) {
  return (
    <Link
      href={`/products/${product._id}`}
      className="flex w-52 shrink-0 flex-col overflow-hidden rounded-lg border border-asphalt-border bg-asphalt-raised transition hover:border-ignition/60"
    >
      <div className="relative aspect-square bg-asphalt">
        {product.images[0] && (
          <Image src={product.images[0]} alt={product.name} fill className="object-cover" sizes="208px" />
        )}
        {/* Điểm liên quan từ Vector Search - minh chứng trực quan cho phần RAG Engine (Phần 4) */}
        <span className="absolute right-1.5 top-1.5 rounded bg-asphalt/90 px-1.5 py-0.5 font-mono text-[10px] text-hazard">
          {(product.score * 100).toFixed(0)}% phù hợp
        </span>
      </div>
      <div className="flex flex-col gap-1.5 p-2.5">
        <p className="line-clamp-2 text-xs font-medium text-ink">{product.name}</p>
        {product.compatible_bikes?.[0] && <CompatPlate bike={product.compatible_bikes[0]} />}
        <p className="font-display text-base font-bold text-ignition">
          {formatPrice(product.salePrice || product.price)}
        </p>
      </div>
    </Link>
  );
}
