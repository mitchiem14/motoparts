"use client";

import { useCategories } from "@/hooks/useCategories";
import { ProductFilters } from "@/lib/types";

const BIKE_BRANDS = ["Honda", "Yamaha", "Suzuki", "SYM", "Piaggio"];
const PRICE_RANGES = [
  { label: "Dưới 200k", min: 0, max: 200000 },
  { label: "200k - 500k", min: 200000, max: 500000 },
  { label: "500k - 1 triệu", min: 500000, max: 1000000 },
  { label: "Trên 1 triệu", min: 1000000, max: undefined },
];

interface Props {
  filters: ProductFilters;
  onChange: (filters: ProductFilters) => void;
}

export function FilterSidebar({ filters, onChange }: Props) {
  const { data: categories } = useCategories();

  function update(patch: Partial<ProductFilters>) {
    onChange({ ...filters, ...patch, page: 1 }); // Reset về trang 1 mỗi khi đổi bộ lọc
  }

  return (
    <aside className="w-full shrink-0 space-y-6 sm:w-56">
      <FilterGroup title="Hãng xe">
        <div className="flex flex-col gap-1">
          {BIKE_BRANDS.map((brand) => (
            <button
              key={brand}
              onClick={() => update({ bikeBrand: filters.bikeBrand === brand ? undefined : brand })}
              className={`rounded px-2 py-1.5 text-left text-sm transition ${
                filters.bikeBrand === brand
                  ? "bg-ignition font-semibold text-asphalt"
                  : "text-ink-muted hover:bg-asphalt-raised hover:text-ink"
              }`}
            >
              {brand}
            </button>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Khoảng giá">
        <div className="flex flex-col gap-1">
          {PRICE_RANGES.map((range) => {
            const active = filters.minPrice === range.min && filters.maxPrice === range.max;
            return (
              <button
                key={range.label}
                onClick={() =>
                  update(active ? { minPrice: undefined, maxPrice: undefined } : { minPrice: range.min, maxPrice: range.max })
                }
                className={`rounded px-2 py-1.5 text-left text-sm transition ${
                  active ? "bg-ignition font-semibold text-asphalt" : "text-ink-muted hover:bg-asphalt-raised hover:text-ink"
                }`}
              >
                {range.label}
              </button>
            );
          })}
        </div>
      </FilterGroup>

      <FilterGroup title="Danh mục">
        <div className="flex flex-col gap-1">
          {categories?.map((cat) => (
            <button
              key={cat._id}
              onClick={() => update({ categoryId: filters.categoryId === cat._id ? undefined : cat._id })}
              className={`rounded px-2 py-1.5 text-left text-sm transition ${
                filters.categoryId === cat._id
                  ? "bg-ignition font-semibold text-asphalt"
                  : "text-ink-muted hover:bg-asphalt-raised hover:text-ink"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </FilterGroup>

      {(filters.bikeBrand || filters.categoryId || filters.minPrice !== undefined) && (
        <button
          onClick={() => onChange({ page: 1, limit: filters.limit })}
          className="font-mono text-xs uppercase tracking-wide text-ignition hover:underline"
        >
          Xóa toàn bộ bộ lọc
        </button>
      )}
    </aside>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-2 font-mono text-xs uppercase tracking-widest text-ink-faint">{title}</h3>
      {children}
    </div>
  );
}
