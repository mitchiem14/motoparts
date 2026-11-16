import { useEffect, useState } from "react";

// Trì hoãn cập nhật giá trị cho tới khi người dùng ngừng gõ - tránh gọi API ở từng phím bấm
export function useDebounce<T>(value: T, delayMs = 300): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(t);
  }, [value, delayMs]);
  return debounced;
}
