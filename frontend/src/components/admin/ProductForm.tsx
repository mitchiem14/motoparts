"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Trash2, X } from "lucide-react";
import { useCategories } from "@/hooks/useCategories";
import { api, uploadFiles, ApiRequestError } from "@/lib/api";
import { compressImage } from "@/lib/compressImage";
import { CompatibleBike, Product } from "@/lib/types";

interface Props {
  initialProduct?: Product; // Có giá trị -> chế độ Sửa, không có -> chế độ Thêm mới
}

export function ProductForm({ initialProduct }: Props) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: categories } = useCategories();
  const isEdit = !!initialProduct;

  // category trả về từ API chi tiết sản phẩm là object đã populate {_id, name, slug},
  // nhưng khi tạo mới ta cần gửi lên đúng chuỗi ObjectId - xử lý cả 2 trường hợp tại đây.
  const initialCategoryId =
    typeof initialProduct?.category === "object" ? initialProduct.category._id : initialProduct?.category ?? "";

  const [form, setForm] = useState({
    sku: initialProduct?.sku ?? "",
    name: initialProduct?.name ?? "",
    brand: initialProduct?.brand ?? "",
    category: initialCategoryId,
    description: initialProduct?.description ?? "",
    price: initialProduct?.price?.toString() ?? "",
    salePrice: initialProduct?.salePrice?.toString() ?? "",
    gift: initialProduct?.gift ?? "",
    stock: initialProduct?.stock?.toString() ?? "",
  });

  const [bikes, setBikes] = useState<CompatibleBike[]>(
    initialProduct?.compatible_bikes?.length ? initialProduct.compatible_bikes : [{ brand: "", model: "" }]
  );
  const [existingImages, setExistingImages] = useState<string[]>(initialProduct?.images ?? []);
  const [removingUrl, setRemovingUrl] = useState<string | null>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function updateBike(index: number, field: keyof CompatibleBike, value: string) {
    setBikes((prev) => prev.map((b, i) => (i === index ? { ...b, [field]: value } : b)));
  }
  function addBikeRow() {
    setBikes((prev) => [...prev, { brand: "", model: "" }]);
  }
  function removeBikeRow(index: number) {
    setBikes((prev) => prev.filter((_, i) => i !== index));
  }

  // Nén từng ảnh ngay khi chọn (không đợi tới lúc bấm Lưu), để lúc submit chỉ cần
  // upload ảnh đã nhẹ sẵn - giảm cảm giác "đứng" như bạn gặp phải trước đó.
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) {
      setFiles([]);
      return;
    }
    setCompressing(true);
    try {
      const compressed = await Promise.all(selected.map((f) => compressImage(f)));
      setFiles(compressed);
    } finally {
      setCompressing(false);
    }
  }

  // Xóa 1 ảnh đã có của sản phẩm - xóa ngay (không đợi bấm Cập nhật)
  async function handleRemoveImage(url: string) {
    if (!initialProduct) return;
    if (!window.confirm("Xóa ảnh này khỏi sản phẩm?")) return;
    setError("");
    setRemovingUrl(url);
    try {
      await api.delete(`/products/${initialProduct._id}/images?url=${encodeURIComponent(url)}`);
      setExistingImages((prev) => prev.filter((u) => u !== url));
      queryClient.invalidateQueries({ queryKey: ["product"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Không xóa được ảnh, vui lòng thử lại");
    } finally {
      setRemovingUrl(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const validBikes = bikes.filter((b) => b.brand.trim() && b.model.trim());
    if (validBikes.length === 0) {
      setError("Cần ít nhất 1 dòng xe tương thích (điền đủ cả Hãng xe và Dòng xe)");
      return;
    }

    setSaving(true);
    const payload = {
      sku: form.sku,
      name: form.name,
      brand: form.brand,
      category: form.category,
      description: form.description || undefined,
      price: Number(form.price),
      salePrice: form.salePrice ? Number(form.salePrice) : undefined,
      gift: form.gift.trim(), // Chuỗi rỗng = bỏ quà tặng (khi sửa sản phẩm)
      stock: Number(form.stock),
      compatible_bikes: validBikes,
    };

    try {
      let productId = initialProduct?._id;

      if (isEdit) {
        // PATCH /api/products/:id - Phần 3, lưu thẳng vào MongoDB
        await api.patch(`/products/${productId}`, payload);
      } else {
        // POST /api/products - tạo mới, backend tự sinh slug và lưu vào collection products
        const created = await api.post<Product>("/products", payload);
        productId = created._id;
      }

      // Upload ảnh (nếu có chọn file) - gọi SAU khi đã có productId, vì endpoint upload
      // ảnh (PATCH /api/products/:id/images) cần sản phẩm đã tồn tại trong DB trước đó.
      if (files.length > 0 && productId) {
        await uploadFiles(`/products/${productId}/images`, files);
      }

      router.push("/admin/products");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Có lỗi xảy ra, vui lòng thử lại");
    } finally {
      setSaving(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ignition";
  const labelClass = "mb-1 block text-xs font-mono uppercase tracking-wide text-ink-faint";

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>Mã phụ kiện (SKU) *</label>
          <input
            required
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            className={inputClass}
            placeholder="VD: BAGA-EXC155-001"
          />
        </div>
        <div>
          <label className={labelClass}>Thương hiệu phụ kiện *</label>
          <input
            required
            value={form.brand}
            onChange={(e) => setForm({ ...form, brand: e.target.value })}
            className={inputClass}
            placeholder="VD: DK Moto"
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Tên sản phẩm *</label>
        <input
          required
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          className={inputClass}
          placeholder="VD: Baga sau CNC chịu lực"
        />
      </div>

      <div>
        <label className={labelClass}>Danh mục *</label>
        <select
          required
          value={form.category}
          onChange={(e) => setForm({ ...form, category: e.target.value })}
          className={inputClass}
        >
          <option value="">-- Chọn danh mục --</option>
          {categories?.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        {categories && categories.length === 0 && (
          <p className="mt-1 text-xs text-hazard">
            Chưa có danh mục nào -{" "}
            <Link href="/admin/categories" className="underline hover:text-ignition">
              tạo danh mục trước tại đây
            </Link>
            .
          </p>
        )}
      </div>

      <div>
        <label className={labelClass}>Mô tả</label>
        <textarea
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={3}
          className={inputClass}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className={labelClass}>Giá (VNĐ) *</label>
          <input
            required
            type="number"
            min={0}
            value={form.price}
            onChange={(e) => setForm({ ...form, price: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Giá khuyến mãi</label>
          <input
            type="number"
            min={0}
            value={form.salePrice}
            onChange={(e) => setForm({ ...form, salePrice: e.target.value })}
            className={inputClass}
            placeholder="Để trống nếu không giảm giá"
          />
        </div>
        <div>
          <label className={labelClass}>Tồn kho *</label>
          <input
            required
            type="number"
            min={0}
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Quà tặng kèm (tùy chọn)</label>
        <input
          value={form.gift}
          maxLength={200}
          onChange={(e) => setForm({ ...form, gift: e.target.value })}
          className={inputClass}
          placeholder='VD: Tặng kèm 2 ốc inox + keo khóa ren'
        />
        <p className="mt-1 text-xs text-ink-faint">Hiển thị trên thẻ sản phẩm và trang chi tiết; được lưu vào đơn hàng khi khách mua.</p>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <label className={labelClass + " mb-0"}>Dòng xe tương thích *</label>
          <button
            type="button"
            onClick={addBikeRow}
            className="flex items-center gap-1 text-xs text-ignition hover:underline"
          >
            <Plus size={14} /> Thêm dòng xe
          </button>
        </div>
        <div className="flex flex-col gap-2">
          {bikes.map((bike, i) => (
            <div key={i} className="flex gap-2">
              <input
                placeholder="Hãng xe (VD: Honda)"
                value={bike.brand}
                onChange={(e) => updateBike(i, "brand", e.target.value)}
                className={inputClass}
              />
              <input
                placeholder="Dòng xe (VD: Wave Alpha)"
                value={bike.model}
                onChange={(e) => updateBike(i, "model", e.target.value)}
                className={inputClass}
              />
              {bikes.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeBikeRow(i)}
                  aria-label="Xóa dòng xe này"
                  className="shrink-0 rounded-lg border border-asphalt-border px-2 text-ink-faint hover:border-red-400 hover:text-red-400"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      <div>
        <label className={labelClass}>Hình ảnh {isEdit && "(thêm ảnh mới, ảnh cũ vẫn được giữ)"}</label>
        <input
          type="file"
          multiple
          accept="image/*"
          onChange={handleFileChange}
          className="text-sm text-ink-muted file:mr-3 file:rounded-full file:border-0 file:bg-asphalt-raised file:px-3 file:py-1.5 file:text-ink"
        />
        {compressing && <p className="mt-1 text-xs text-hazard">Đang nén ảnh, vui lòng đợi một chút...</p>}
        {!compressing && files.length > 0 && (
          <p className="mt-1 text-xs text-ink-faint">
            Đã chọn {files.length} ảnh (đã nén còn tổng cộng{" "}
            {(files.reduce((sum, f) => sum + f.size, 0) / 1024 / 1024).toFixed(1)}MB)
          </p>
        )}
        {isEdit && existingImages.length > 0 && (
          <div className="mt-3">
            <p className="mb-2 text-xs text-ink-faint">
              Ảnh hiện có ({existingImages.length}) - ảnh đầu tiên là ảnh đại diện. Bấm dấu X để xóa.
            </p>
            <div className="flex flex-wrap gap-3">
              {existingImages.map((url, i) => (
                <div
                  key={url}
                  className="group relative h-24 w-24 overflow-hidden rounded-lg border border-asphalt-border bg-asphalt-surface"
                >
                  <Image src={url} alt={`Ảnh ${i + 1}`} fill className="object-cover" sizes="96px" />
                  {i === 0 && (
                    <span className="absolute bottom-0 left-0 right-0 bg-black/60 py-0.5 text-center text-[10px] text-white">
                      Ảnh chính
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemoveImage(url)}
                    disabled={removingUrl === url}
                    aria-label="Xóa ảnh này"
                    className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white transition hover:bg-red-500 disabled:opacity-50"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      <div className="flex gap-3 pt-2">
        <button
          type="submit"
          disabled={saving || compressing}
          className="rounded-full bg-ignition px-6 py-2.5 font-display font-bold uppercase tracking-wide text-asphalt transition hover:bg-ignition-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? "Đang lưu..." : isEdit ? "Cập nhật sản phẩm" : "Tạo sản phẩm"}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-full border border-asphalt-border px-6 py-2.5 text-ink-muted transition hover:text-ink"
        >
          Hủy
        </button>
      </div>
    </form>
  );
}
