"use client";

import { useState } from "react";
import Image from "next/image";
import { ZoomIn } from "lucide-react";

const ZOOM = 2.5; // Mức phóng to

interface Props {
  src: string;
  alt: string;
  priority?: boolean;
  sizes?: string;
  children?: React.ReactNode; // Nhãn nổi trên ảnh (VD: "Giảm giá"), luôn nằm trên lớp phóng to
}

// Phóng to chi tiết sản phẩm khi rê chuột: vùng đang trỏ được phóng 2.5 lần và đi theo con trỏ.
// Dùng background-image (không cần tải thêm ảnh khác) nên mượt; trên thiết bị cảm ứng không có hover
// nên ảnh hiển thị bình thường, không bị ảnh hưởng.
export function ImageMagnifier({ src, alt, priority, sizes, children }: Props) {
  const [zooming, setZooming] = useState(false);
  const [pos, setPos] = useState({ x: 50, y: 50 }); // Tọa độ con trỏ theo % của khung ảnh

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setPos({ x, y });
  }

  return (
    <div
      className="group relative aspect-square cursor-zoom-in overflow-hidden rounded-lg border border-asphalt-border bg-asphalt-surface"
      onMouseEnter={() => setZooming(true)}
      onMouseLeave={() => setZooming(false)}
      onMouseMove={onMove}
    >
      <Image src={src} alt={alt} fill className="object-cover" sizes={sizes ?? "(max-width: 1024px) 100vw, 50vw"} priority={priority} />

      {/* Lớp phóng to, chỉ hiện khi đang rê chuột */}
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 bg-no-repeat transition-opacity duration-150 ${zooming ? "opacity-100" : "opacity-0"}`}
        style={{
          backgroundImage: `url("${src}")`,
          backgroundSize: `${ZOOM * 100}%`,
          backgroundPosition: `${pos.x}% ${pos.y}%`,
        }}
      />

      {!zooming && (
        <span className="pointer-events-none absolute bottom-2 right-2 hidden items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-[10px] text-white/90 md:flex">
          <ZoomIn size={12} /> Rê chuột để phóng to
        </span>
      )}
      {children}
    </div>
  );
}
