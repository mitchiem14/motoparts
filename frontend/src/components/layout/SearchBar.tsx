"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, X, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import { Product } from "@/lib/types";
import { formatPrice } from "@/lib/utils";
import { useDebounce } from "@/hooks/useDebounce";

const MIN_CHARS = 2;

interface Props {
  className?: string;
  autoFocus?: boolean;
  onDone?: () => void; // Gọi sau khi điều hướng xong (để đóng ô tìm kiếm trên mobile)
}

// Ô tìm kiếm có gợi ý ngay khi gõ: hiện tối đa 6 sản phẩm khớp (tìm không phân biệt dấu),
// Enter hoặc bấm "Xem tất cả" để sang trang kết quả đầy đủ /products?search=...
export function SearchBar({ className = "", autoFocus, onDone }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1); // -1: chưa chọn dòng nào bằng phím mũi tên
  const wrapperRef = useRef<HTMLDivElement>(null);

  const debounced = useDebounce(query.trim(), 300);
  const enabled = debounced.length >= MIN_CHARS;

  const { data: results, isFetching } = useQuery({
    queryKey: ["search-suggest", debounced],
    queryFn: () => api.get<Product[]>(`/products?search=${encodeURIComponent(debounced)}&limit=6`),
    enabled,
    staleTime: 30_000,
  });

  // Bấm ra ngoài thì đóng dropdown
  useEffect(() => {
    function onPointerDown(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  useEffect(() => setActive(-1), [debounced]);

  function finish() {
    setOpen(false);
    onDone?.();
  }

  function goToResults() {
    const q = query.trim();
    if (!q) return;
    router.push(`/products?search=${encodeURIComponent(q)}`);
    finish();
  }

  function goToProduct(id: string) {
    router.push(`/products/${id}`);
    finish();
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const count = results?.length ?? 0;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1 > count ? 0 : i + 1)); // index == count là dòng "Xem tất cả"
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i <= 0 ? count : i - 1));
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (results && active >= 0 && active < results.length) goToProduct(results[active]._id);
      else goToResults();
    }
  }

  const showDropdown = open && enabled;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div className="flex items-center gap-2 rounded-full border border-asphalt-border bg-asphalt-surface px-3 py-1.5 transition focus-within:border-ignition">
        <Search size={16} className="shrink-0 text-ink-faint" />
        <input
          type="text"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Tìm phụ kiện, dòng xe, mã SP..."
          aria-label="Tìm kiếm sản phẩm"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls="search-suggestions"
          className="w-full bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
        />
        {isFetching && enabled && <Loader2 size={14} className="shrink-0 animate-spin text-ink-faint" />}
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setOpen(false);
            }}
            aria-label="Xóa từ khóa"
            className="shrink-0 text-ink-faint hover:text-ink"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {showDropdown && (
        <div
          id="search-suggestions"
          role="listbox"
          className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-lg border border-asphalt-border bg-asphalt-surface shadow-xl"
        >
          {results && results.length > 0 ? (
            <>
              {results.map((p, i) => {
                const price = p.salePrice && p.salePrice < p.price ? p.salePrice : p.price;
                return (
                  <button
                    key={p._id}
                    type="button"
                    role="option"
                    aria-selected={active === i}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => goToProduct(p._id)}
                    className={`flex w-full items-center gap-3 px-3 py-2 text-left transition ${
                      active === i ? "bg-asphalt-raised" : ""
                    }`}
                  >
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-asphalt-raised">
                      {p.images?.[0] && <Image src={p.images[0]} alt="" fill sizes="40px" className="object-cover" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm text-ink">{p.name}</p>
                      <p className="truncate font-mono text-[10px] text-ink-faint">
                        {p.brand}
                        {p.compatible_bikes?.[0] && ` · ${p.compatible_bikes[0].brand} ${p.compatible_bikes[0].model}`}
                      </p>
                    </div>
                    <span className="shrink-0 font-display text-sm font-bold text-ignition">{formatPrice(price)}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onMouseEnter={() => setActive(results.length)}
                onClick={goToResults}
                className={`flex w-full items-center justify-between border-t border-asphalt-border px-3 py-2.5 text-sm text-ignition transition ${
                  active === results.length ? "bg-asphalt-raised" : ""
                }`}
              >
                <span>Xem tất cả kết quả cho &ldquo;{query.trim()}&rdquo;</span>
                <span aria-hidden>→</span>
              </button>
            </>
          ) : (
            <div className="px-4 py-5 text-center text-sm text-ink-muted">
              {isFetching || debounced !== query.trim() ? (
                "Đang tìm..."
              ) : (
                <>
                  Không tìm thấy sản phẩm nào cho &ldquo;{debounced}&rdquo;.
                  <br />
                  <span className="text-xs text-ink-faint">Thử từ khóa ngắn hơn, hoặc hỏi MotoBot để được tư vấn.</span>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
