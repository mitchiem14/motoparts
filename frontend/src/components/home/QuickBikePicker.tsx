"use client";

import { useRouter } from "next/navigation";
import { CompatPlate } from "@/components/product/CompatPlate";

// Danh sách dòng xe phổ biến nhất tại Việt Nam - dữ liệu tĩnh cho demo,
// thực tế nên lấy từ aggregation "top dòng xe được tra cứu nhiều nhất" trên Backend.
const POPULAR_BIKES = [
  { brand: "Honda", model: "Wave Alpha" },
  { brand: "Honda", model: "Winner X" },
  { brand: "Honda", model: "Vision" },
  { brand: "Honda", model: "SH" },
  { brand: "Yamaha", model: "Exciter 155" },
  { brand: "Yamaha", model: "Sirius" },
  { brand: "Yamaha", model: "Janus" },
  { brand: "Suzuki", model: "Raider R150" },
];

export function QuickBikePicker() {
  const router = useRouter();

  return (
    <div>
      <p className="mb-3 font-mono text-xs uppercase tracking-widest text-ink-faint">
        Chọn nhanh xe của bạn
      </p>
      <div className="flex flex-wrap gap-2">
        {POPULAR_BIKES.map((bike) => (
          <button
            key={bike.model}
            onClick={() => router.push(`/products?bikeBrand=${bike.brand}&bikeModel=${encodeURIComponent(bike.model)}`)}
            className="transition hover:-translate-y-0.5 hover:brightness-110"
          >
            <CompatPlate bike={bike} size="lg" />
          </button>
        ))}
      </div>
    </div>
  );
}
