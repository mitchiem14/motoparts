"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Star, BadgeCheck } from "lucide-react";
import { api, ApiRequestError } from "@/lib/api";
import { MyReviewStatus, Review, ReviewSummary } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";

export function StarRating({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(value) ? "fill-hazard text-hazard" : "text-asphalt-border"} />
      ))}
    </span>
  );
}

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  return (
    <span className="inline-flex gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onMouseEnter={() => setHover(n)} onClick={() => onChange(n)} aria-label={`${n} sao`}>
          <Star size={26} className={n <= shown ? "fill-hazard text-hazard" : "text-asphalt-border"} />
        </button>
      ))}
    </span>
  );
}

const RATING_TEXT = ["", "Rất tệ", "Chưa tốt", "Bình thường", "Tốt", "Tuyệt vời"];

interface ReviewData {
  reviews: Review[];
  summary: ReviewSummary;
}

export function ReviewSection({ productId }: { productId: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");

  const { data } = useQuery({
    queryKey: ["reviews", productId],
    queryFn: () => api.get<ReviewData>(`/reviews/product/${productId}`),
  });
  const { data: mine } = useQuery({
    queryKey: ["my-review", productId, user?.id],
    queryFn: () => api.get<MyReviewStatus>(`/reviews/product/${productId}/mine`),
    enabled: !!user,
  });

  function refreshAll() {
    queryClient.invalidateQueries({ queryKey: ["reviews", productId] });
    queryClient.invalidateQueries({ queryKey: ["my-review", productId] });
    queryClient.invalidateQueries({ queryKey: ["product", productId] }); // Cập nhật số sao ở đầu trang
    queryClient.invalidateQueries({ queryKey: ["products"] });
  }
  const onError = (err: unknown) => setError(err instanceof ApiRequestError ? err.message : "Có lỗi xảy ra, vui lòng thử lại");

  const submitMutation = useMutation({
    mutationFn: () =>
      editing && mine?.myReview
        ? api.patch(`/reviews/${mine.myReview._id}`, { rating, comment })
        : api.post(`/reviews/product/${productId}`, { rating, comment }),
    onSuccess: () => {
      setRating(0);
      setComment("");
      setEditing(false);
      setError("");
      refreshAll();
    },
    onError,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/reviews/${id}`),
    onSuccess: refreshAll,
    onError: (err) => alert(err instanceof ApiRequestError ? err.message : "Không xóa được đánh giá"),
  });

  const summary = data?.summary;
  const reviews = data?.reviews ?? [];
  const myReview = mine?.myReview;
  const showForm = !!user && (mine?.canReview || editing);

  return (
    <section className="mt-14 border-t border-asphalt-border pt-8" id="reviews">
      <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-ink">Đánh giá của khách hàng</h2>

      {summary && (
        <div className="mt-5 grid gap-6 sm:grid-cols-[180px_1fr]">
          <div className="flex flex-col items-center justify-center rounded-lg border border-asphalt-border bg-asphalt-surface p-4">
            <p className="font-display text-5xl font-bold text-ignition">{summary.count ? summary.average.toFixed(1) : "—"}</p>
            <StarRating value={summary.average} size={18} />
            <p className="mt-1 text-xs text-ink-muted">{summary.count} đánh giá</p>
          </div>
          <ul className="flex flex-col justify-center gap-1.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = summary.distribution[String(star)] ?? 0;
              const pct = summary.count ? (count / summary.count) * 100 : 0;
              return (
                <li key={star} className="flex items-center gap-2 text-xs text-ink-muted">
                  <span className="w-8">{star} sao</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-asphalt-raised">
                    <span className="block h-full rounded-full bg-hazard" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="w-6 text-right font-mono">{count}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* ----- Form đánh giá ----- */}
      <div className="mt-6">
        {!user && (
          <p className="text-sm text-ink-muted">
            <Link href="/login" className="text-ignition hover:underline">
              Đăng nhập
            </Link>{" "}
            để viết đánh giá.
          </p>
        )}
        {user && mine && !mine.purchased && !myReview && (
          <p className="rounded-lg border border-asphalt-border bg-asphalt-surface p-3 text-sm text-ink-muted">
            Chỉ khách hàng đã nhận sản phẩm này mới có thể đánh giá, để mọi nhận xét đều đến từ người đã dùng thật.
          </p>
        )}
        {showForm && (
          <form
            className="rounded-lg border border-asphalt-border bg-asphalt-surface p-4"
            onSubmit={(e) => {
              e.preventDefault();
              setError("");
              if (rating < 1) return setError("Vui lòng chọn số sao");
              submitMutation.mutate();
            }}
          >
            <p className="mb-2 text-sm font-medium text-ink">{editing ? "Chỉnh sửa đánh giá của bạn" : "Bạn thấy sản phẩm này thế nào?"}</p>
            <div className="flex items-center gap-3">
              <StarPicker value={rating} onChange={setRating} />
              {rating > 0 && <span className="text-sm text-hazard">{RATING_TEXT[rating]}</span>}
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Chia sẻ trải nghiệm: chất lượng, độ vừa xe, lắp đặt..."
              className="mt-3 w-full rounded-lg border border-asphalt-border bg-asphalt px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ignition"
            />
            {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
            <div className="mt-3 flex gap-2">
              <button type="submit" disabled={submitMutation.isPending} className="rounded-full bg-ignition px-5 py-2 text-sm font-semibold text-asphalt transition hover:bg-ignition-hover disabled:opacity-50">
                {submitMutation.isPending ? "Đang gửi..." : editing ? "Lưu thay đổi" : "Gửi đánh giá"}
              </button>
              {editing && (
                <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 text-sm text-ink-muted hover:text-ink">
                  Hủy
                </button>
              )}
            </div>
          </form>
        )}
      </div>

      {/* ----- Danh sách ----- */}
      <ul className="mt-6 divide-y divide-asphalt-border">
        {reviews.length === 0 && <li className="py-4 text-sm text-ink-muted">Chưa có đánh giá nào. Hãy là người đầu tiên!</li>}
        {reviews.map((r) => {
          const author = typeof r.user === "object" ? r.user : null;
          const isMine = !!myReview && myReview._id === r._id;
          const canDelete = isMine || user?.role === "admin";
          return (
            <li key={r._id} className="py-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-ink">{author?.name ?? "Khách hàng"}</span>
                <span className="flex items-center gap-1 text-[11px] text-green-400">
                  <BadgeCheck size={13} /> Đã mua hàng
                </span>
                {isMine && <span className="rounded bg-ignition/15 px-1.5 text-[10px] text-ignition">Của bạn</span>}
              </div>
              <div className="mt-1 flex items-center gap-2">
                <StarRating value={r.rating} size={14} />
                <span className="font-mono text-[10px] text-ink-faint">
                  {new Date(r.createdAt).toLocaleDateString("vi-VN")}
                  {r.updatedAt !== r.createdAt && " (đã chỉnh sửa)"}
                </span>
              </div>
              {r.comment && <p className="mt-2 whitespace-pre-line text-sm text-ink-muted">{r.comment}</p>}
              {(isMine || canDelete) && (
                <div className="mt-2 flex gap-3 text-xs">
                  {isMine && (
                    <button
                      onClick={() => {
                        setEditing(true);
                        setRating(r.rating);
                        setComment(r.comment);
                        window.scrollTo({ top: document.getElementById("reviews")?.offsetTop ?? 0, behavior: "smooth" });
                      }}
                      className="text-ignition hover:underline"
                    >
                      Sửa
                    </button>
                  )}
                  {canDelete && (
                    <button onClick={() => confirm("Xóa đánh giá này?") && deleteMutation.mutate(r._id)} className="text-red-400 hover:underline">
                      Xóa{!isMine && " (quản trị)"}
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
