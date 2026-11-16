import type { Config } from "tailwindcss";

// Bảng màu lấy cảm hứng từ garage sửa xe & bảng đồng hồ (dashboard) xe máy:
// nền asphalt tối, điểm nhấn cam tín hiệu an toàn (ignition) và vàng phản quang (hazard).
export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        asphalt: {
          DEFAULT: "#14171A",
          surface: "#1C2024",
          raised: "#242930",
          border: "#2E343B",
        },
        ignition: {
          DEFAULT: "#FF5A1F",
          hover: "#FF7440",
          muted: "#7A3218",
        },
        hazard: "#F5C518",
        ink: {
          DEFAULT: "#F4F5F6",
          muted: "#9AA2AC",
          faint: "#5D646D",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-body)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      borderRadius: {
        plate: "4px", // Bo góc kiểu biển số xe - dùng riêng cho CompatPlate
      },
    },
  },
  plugins: [],
} satisfies Config;
