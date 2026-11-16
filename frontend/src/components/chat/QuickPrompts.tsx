const PROMPTS = [
  "Xe Wave Alpha nên lắp gương nào đẹp?",
  "Baga chở đồ cho Exciter 155 giá dưới 300k",
  "Đèn LED trợ sáng cho SH tầm bao nhiêu?",
  "Tư vấn ốp che mưa cho Vision",
];

export function QuickPrompts({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2 px-4 pb-3">
      {PROMPTS.map((prompt) => (
        <button
          key={prompt}
          onClick={() => onPick(prompt)}
          className="rounded-full border border-asphalt-border px-3 py-1.5 text-left text-xs text-ink-muted transition hover:border-ignition hover:text-ink"
        >
          {prompt}
        </button>
      ))}
    </div>
  );
}
