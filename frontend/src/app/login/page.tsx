"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { ApiRequestError } from "@/lib/api";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(email, password);
      // Khách hàng lẫn Admin đều quay về trang chính - Admin sẽ tự thấy thêm mục
      // "Quản trị" xuất hiện ở Header vì Header đọc role từ AuthContext.
      router.push("/");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Đăng nhập thất bại, vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-2.5 text-ink placeholder:text-ink-faint focus:border-ignition";

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Đăng nhập</h1>
      <p className="mt-1 text-sm text-ink-muted">Dùng chung cho khách hàng và quản trị viên.</p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
        <div>
          <label className="mb-1.5 block text-xs font-mono uppercase tracking-wide text-ink-faint">
            Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
            placeholder="ban@example.com"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-mono uppercase tracking-wide text-ink-faint">
            Mật khẩu
          </label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
            placeholder="••••••••"
          />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 rounded-full bg-ignition py-2.5 font-display text-base font-bold uppercase tracking-wide text-asphalt transition hover:bg-ignition-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Đang đăng nhập..." : "Đăng nhập"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Chưa có tài khoản?{" "}
        <Link href="/register" className="text-ignition hover:underline">
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}
