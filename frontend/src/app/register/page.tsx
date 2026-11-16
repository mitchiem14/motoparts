"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { ApiRequestError } from "@/lib/api";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();

  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register(form);
      router.push("/");
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : "Đăng ký thất bại, vui lòng thử lại");
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-asphalt-border bg-asphalt-surface px-3 py-2.5 text-ink placeholder:text-ink-faint focus:border-ignition";
  const labelClass = "mb-1.5 block text-xs font-mono uppercase tracking-wide text-ink-faint";

  return (
    <div className="mx-auto flex min-h-[75vh] max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-ink">Đăng ký</h1>
      <p className="mt-1 text-sm text-ink-muted">Tạo tài khoản khách hàng mới để đặt hàng và lưu lịch sử chat.</p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-4">
        <div>
          <label className={labelClass}>Họ và tên</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className={inputClass}
            placeholder="Nguyễn Văn A"
          />
        </div>

        <div>
          <label className={labelClass}>Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={inputClass}
            placeholder="ban@example.com"
          />
        </div>

        <div>
          <label className={labelClass}>Số điện thoại (tùy chọn)</label>
          <input
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className={inputClass}
            placeholder="0901234567"
          />
        </div>

        <div>
          <label className={labelClass}>Mật khẩu</label>
          <input
            type="password"
            required
            minLength={6}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className={inputClass}
            placeholder="Tối thiểu 6 ký tự"
          />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 rounded-full bg-ignition py-2.5 font-display text-base font-bold uppercase tracking-wide text-asphalt transition hover:bg-ignition-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Đang tạo tài khoản..." : "Đăng ký"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-ink-muted">
        Đã có tài khoản?{" "}
        <Link href="/login" className="text-ignition hover:underline">
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
