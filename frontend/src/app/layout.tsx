import type { Metadata } from "next";
import { Barlow_Condensed, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ChatWidget } from "@/components/chat/ChatWidget";

const display = Barlow_Condensed({
  subsets: ["latin", "vietnamese"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});
const body = Inter({ subsets: ["latin", "vietnamese"], variable: "--font-body" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono" });

export const metadata: Metadata = {
  title: "MotoParts AI — Phụ kiện xe máy đúng dòng xe của bạn",
  description: "Nền tảng bán phụ kiện xe máy tích hợp AI tư vấn theo đúng dòng xe bạn đang chạy.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${display.variable} ${body.variable} ${mono.variable}`}>
      <body className="min-h-screen font-body">
        <Providers>
          <Header />
          <main>{children}</main>
          <Footer />
          {/* Widget chatbot nổi góc màn hình - hiển thị trên MỌI trang */}
          <ChatWidget />
        </Providers>
      </body>
    </html>
  );
}
