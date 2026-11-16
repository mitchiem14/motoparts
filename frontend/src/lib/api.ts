const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export class ApiRequestError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

// Access Token giữ trong biến bộ nhớ (module-level), KHÔNG lưu localStorage để tránh
// rủi ro bị đọc trộm qua tấn công XSS. AuthContext sẽ gọi setAccessToken() mỗi khi
// đăng nhập/làm mới/đăng xuất để đồng bộ giá trị dùng chung cho mọi request API.
let accessToken: string | null = null;
export function setAccessToken(token: string | null) {
  accessToken = token;
}
export function getAccessToken() {
  return accessToken;
}

// Gộp nhiều request bị 401 xảy ra cùng lúc thành DUY NHẤT 1 lần gọi refresh - tránh
// trường hợp nhiều component cùng lúc phát hiện hết hạn token và gọi refresh trùng lặp.
let refreshPromise: Promise<string | null> | null = null;
async function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_URL}/auth/refresh`, { method: "POST", credentials: "include" })
      .then(async (res) => {
        if (!res.ok) return null;
        const json = await res.json();
        return json.data.accessToken as string;
      })
      .catch(() => null)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function request<T>(path: string, options: RequestInit = {}, isRetry = false): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
      ...options.headers,
    },
    credentials: "include", // Gửi kèm cookie refreshToken (Phần 3)
  });

  // Access Token hết hạn (sống 15 phút) - tự động làm mới 1 lần rồi gọi lại request gốc,
  // để người dùng không bị văng ra ngoài đột ngột khi đang thao tác lâu ở trang Admin.
  if (res.status === 401 && !isRetry) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      setAccessToken(newToken);
      return request<T>(path, options, true);
    }
  }

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    throw new ApiRequestError(json?.message || "Có lỗi xảy ra, vui lòng thử lại", res.status);
  }
  return json.data as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};

// Upload file (multipart/form-data) - tách riêng vì không thể gửi FormData kèm header
// Content-Type: application/json như các hàm trên (trình duyệt tự set boundary cho multipart).
export async function uploadFiles<T>(path: string, files: File[], fieldName = "images"): Promise<T> {
  const formData = new FormData();
  files.forEach((file) => formData.append(fieldName, file));

  const res = await fetch(`${API_URL}${path}`, {
    method: "PATCH",
    headers: { ...(accessToken && { Authorization: `Bearer ${accessToken}` }) },
    credentials: "include",
    body: formData,
  });

  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiRequestError(json?.message || "Tải ảnh lên thất bại", res.status);
  }
  return json.data as T;
}

export { API_URL };
