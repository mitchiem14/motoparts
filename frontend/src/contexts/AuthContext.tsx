"use client";

import { createContext, useContext, useEffect, useState, useCallback, ReactNode } from "react";
import { api, setAccessToken, API_URL } from "@/lib/api";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "admin" | "customer";
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean; // true trong lúc đang thử khôi phục phiên đăng nhập lúc app khởi động
  login: (email: string, password: string) => Promise<void>;
  register: (data: { name: string; email: string; password: string; phone?: string }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Lúc app khởi động (hoặc người dùng F5 lại trang), thử lấy Access Token mới bằng
  // Refresh Token đang nằm trong httpOnly cookie - nếu thành công nghĩa là phiên đăng
  // nhập trước đó vẫn còn hiệu lực, khôi phục lại trạng thái user mà KHÔNG cần đăng nhập lại.
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_URL}/auth/refresh`, { method: "POST", credentials: "include" });
        if (!res.ok) throw new Error("Không có phiên đăng nhập nào trước đó");

        const json = await res.json();
        setAccessToken(json.data.accessToken);

        const me = await api.get<AuthUser>("/auth/me");
        setUser(me);
      } catch {
        setAccessToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await api.post<{ accessToken: string; user: AuthUser }>("/auth/login", { email, password });
    setAccessToken(data.accessToken);
    setUser(data.user);
  }, []);

  const register = useCallback(
    async (payload: { name: string; email: string; password: string; phone?: string }) => {
      await api.post("/auth/register", payload);
      // Đăng ký xong tự động đăng nhập luôn cho mượt trải nghiệm, khỏi bắt người dùng gõ lại
      await login(payload.email, payload.password);
    },
    [login]
  );

  const logout = useCallback(async () => {
    await api.post("/auth/logout").catch(() => {});
    setAccessToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout }}>{children}</AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth() phải được gọi bên trong <AuthProvider>");
  return ctx;
}
