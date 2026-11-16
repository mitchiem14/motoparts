"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Trash2, X, Check } from "lucide-react";
import { api, ApiRequestError } from "@/lib/api";
import { Category } from "@/lib/types";
import { AdminGuard } from "@/components/admin/AdminGuard";
import { AdminNav } from "@/components/admin/AdminNav";

const inputClass =
  "w-full rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ignition";

function AdminCategoriesContent() {
  const queryClient = useQueryClient();
  const { data: categories, isLoading } = useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<Category[]>("/categories"),
  });

  // ----- Form thêm mới -----
  const [newForm, setNewForm] = useState({ name: "", icon: "", parent: "" });
  const [createError, setCreateError] = useState("");

  const createMutation = useMutation({
    mutationFn: (payload: { name: string; icon?: string; parent?: string | null }) =>
      api.post<Category>("/categories", payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setNewForm({ name: "", icon: "", parent: "" });
      setCreateError("");
    },
    onError: (err) => setCreateError(err instanceof ApiRequestError ? err.message : "Tạo danh mục thất bại"),
  });

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newForm.name.trim()) return;
    createMutation.mutate({
      name: newForm.name.trim(),
      icon: newForm.icon.trim() || undefined,
      parent: newForm.parent || null,
    });
  }

  // ----- Sửa inline -----
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: "", icon: "" });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<Category> }) =>
      api.patch<Category>(`/categories/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
      setEditingId(null);
    },
  });

  function startEdit(cat: Category) {
    setEditingId(cat._id);
    setEditForm({ name: cat.name, icon: cat.icon ?? "" });
  }
  function saveEdit(id: string) {
    updateMutation.mutate({ id, payload: { name: editForm.name, icon: editForm.icon || undefined } });
  }

  // ----- Xóa (soft delete) -----
  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/categories/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["categories"] }),
  });

  function handleDelete(id: string, name: string) {
    if (confirm(`Ẩn danh mục "${name}"? Sản phẩm thuộc danh mục này sẽ không bị xóa.`)) {
      deleteMutation.mutate(id);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Quản trị</h1>
      <AdminNav />

      {/* Form thêm danh mục mới */}
      <form
        onSubmit={handleCreate}
        className="mb-8 flex flex-col gap-3 rounded-lg border border-asphalt-border bg-asphalt-surface p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <label className="mb-1 block text-xs font-mono uppercase tracking-wide text-ink-faint">
            Tên danh mục mới *
          </label>
          <input
            required
            value={newForm.name}
            onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
            className={inputClass}
            placeholder="VD: Gương chiếu hậu"
          />
        </div>
        <div className="sm:w-40">
          <label className="mb-1 block text-xs font-mono uppercase tracking-wide text-ink-faint">
            Icon (tùy chọn)
          </label>
          <input
            value={newForm.icon}
            onChange={(e) => setNewForm({ ...newForm, icon: e.target.value })}
            className={inputClass}
            placeholder="🪞"
          />
        </div>
        <div className="sm:w-48">
          <label className="mb-1 block text-xs font-mono uppercase tracking-wide text-ink-faint">
            Danh mục cha (tùy chọn)
          </label>
          <select
            value={newForm.parent}
            onChange={(e) => setNewForm({ ...newForm, parent: e.target.value })}
            className={inputClass}
          >
            <option value="">-- Không có --</option>
            {categories?.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-ignition px-4 py-2 text-sm font-semibold text-asphalt transition hover:bg-ignition-hover disabled:opacity-50"
        >
          <Plus size={16} /> Thêm
        </button>
      </form>
      {createError && <p className="-mt-5 mb-5 text-sm text-red-400">{createError}</p>}

      {/* Danh sách danh mục */}
      {isLoading && <p className="text-ink-muted">Đang tải...</p>}

      {!isLoading && (!categories || categories.length === 0) && (
        <p className="text-ink-muted">Chưa có danh mục nào - thêm danh mục đầu tiên ở form bên trên.</p>
      )}

      {categories && categories.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-asphalt-border">
          <table className="w-full text-sm">
            <thead className="bg-asphalt-raised text-left text-ink-muted">
              <tr>
                <th className="p-3 font-medium">Tên</th>
                <th className="p-3 font-medium">Slug</th>
                <th className="p-3 font-medium">Danh mục cha</th>
                <th className="p-3 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => {
                const isEditing = editingId === cat._id;
                const parentName = categories.find((c) => c._id === cat.parent)?.name;

                return (
                  <tr key={cat._id} className="border-t border-asphalt-border">
                    {isEditing ? (
                      <>
                        <td className="p-2">
                          <input
                            value={editForm.name}
                            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                            className={inputClass}
                          />
                        </td>
                        <td className="p-2 font-mono text-xs text-ink-faint">{cat.slug}</td>
                        <td className="p-2">
                          <input
                            value={editForm.icon}
                            onChange={(e) => setEditForm({ ...editForm, icon: e.target.value })}
                            placeholder="Icon"
                            className={inputClass}
                          />
                        </td>
                        <td className="p-2">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => saveEdit(cat._id)}
                              aria-label="Lưu"
                              className="rounded p-1.5 text-ink-muted hover:bg-asphalt-raised hover:text-green-400"
                            >
                              <Check size={16} />
                            </button>
                            <button
                              onClick={() => setEditingId(null)}
                              aria-label="Hủy"
                              className="rounded p-1.5 text-ink-muted hover:bg-asphalt-raised hover:text-ink"
                            >
                              <X size={16} />
                            </button>
                          </div>
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="p-3 text-ink">
                          {cat.icon && <span className="mr-1.5">{cat.icon}</span>}
                          {cat.name}
                        </td>
                        <td className="p-3 font-mono text-xs text-ink-faint">{cat.slug}</td>
                        <td className="p-3 text-ink-muted">{parentName ?? "—"}</td>
                        <td className="p-3">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => startEdit(cat)}
                              aria-label={`Sửa ${cat.name}`}
                              className="rounded p-1.5 text-ink-muted transition hover:bg-asphalt-raised hover:text-ink"
                            >
                              <Pencil size={16} />
                            </button>
                            <button
                              onClick={() => handleDelete(cat._id, cat.name)}
                              aria-label={`Xóa ${cat.name}`}
                              className="rounded p-1.5 text-ink-muted transition hover:bg-asphalt-raised hover:text-red-400"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function AdminCategoriesPage() {
  return (
    <AdminGuard>
      <AdminCategoriesContent />
    </AdminGuard>
  );
}
