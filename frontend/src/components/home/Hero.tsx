import { QuickBikePicker } from "./QuickBikePicker";

const STATS = [
  { value: "1.200+", label: "Phụ kiện đang bán" },
  { value: "80+", label: "Dòng xe hỗ trợ" },
  { value: "< 3s", label: "AI phản hồi tư vấn" },
];

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-asphalt-border">
      {/* Vệt sáng cam mờ phía sau - gợi đèn pha xe máy, tiết chế, không lấn nội dung */}
      <div className="pointer-events-none absolute -left-24 top-0 h-72 w-72 rounded-full bg-ignition/20 blur-[100px]" />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-ignition">
          Đúng phụ kiện — Đúng dòng xe — Đúng nhu cầu
        </p>

        <h1 className="max-w-2xl font-display text-5xl font-bold uppercase leading-[0.95] tracking-tight text-ink sm:text-7xl">
          Đừng lắp bừa,
          <br />
          hỏi <span className="text-ignition">AI</span> trước đã.
        </h1>

        <p className="mt-6 max-w-xl text-base text-ink-muted sm:text-lg">
          Mô tả dòng xe và nhu cầu của bạn, trợ lý AI sẽ lọc đúng phụ kiện tương thích
          từ hàng nghìn sản phẩm — không còn cảnh mua nhầm vì đọc thông số sai.
        </p>

        <div className="mt-10">
          <QuickBikePicker />
        </div>

        {/* Dải chỉ số kiểu bảng đồng hồ - vạch chia ngăn cách như kim đồng hồ tốc độ */}
        <dl className="mt-16 flex max-w-xl divide-x divide-asphalt-border border-y border-asphalt-border">
          {STATS.map((stat) => (
            <div key={stat.label} className="flex-1 px-4 py-3 first:pl-0">
              <dt className="font-mono text-[11px] uppercase tracking-wider text-ink-faint">{stat.label}</dt>
              <dd className="font-display text-3xl font-bold text-ink">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
