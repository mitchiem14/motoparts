"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, X, Send, Bot } from "lucide-react";
import { useChatStream } from "@/hooks/useChatStream";
import { ChatBubble } from "./ChatBubble";
import { QuickPrompts } from "./QuickPrompts";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const { messages, isStreaming, sendMessage } = useChatStream();
  const scrollRef = useRef<HTMLDivElement>(null);

  // Tự động cuộn xuống tin nhắn mới nhất mỗi khi có token mới đổ về
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  function handleSend(text?: string) {
    const content = (text ?? input).trim();
    if (!content || isStreaming) return;
    sendMessage(content);
    setInput("");
  }

  return (
    <>
      {/* Nút mở/đóng chat - luôn nổi góc phải dưới trên MỌI trang */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Đóng trợ lý AI" : "Mở trợ lý AI"}
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-ignition text-asphalt shadow-lg shadow-ignition/30 transition hover:bg-ignition-hover hover:shadow-xl active:scale-95"
      >
        {open ? <X size={24} /> : <MessageCircle size={24} />}
      </button>

      {open && (
        <div className="fixed bottom-24 right-5 z-50 flex h-[32rem] w-[23rem] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-asphalt-border bg-asphalt-surface shadow-2xl">
          {/* Header widget */}
          <div className="flex items-center gap-2.5 border-b border-asphalt-border bg-asphalt-raised px-4 py-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-ignition text-asphalt">
              <Bot size={18} />
            </div>
            <div>
              <p className="font-display text-sm font-bold uppercase tracking-wide text-ink">MotoBot</p>
              <p className="font-mono text-[10px] text-ink-faint">Chuyên gia tư vấn phụ kiện xe máy</p>
            </div>
          </div>

          {/* Khung tin nhắn - cuộn được, tự trôi xuống dưới cùng */}
          <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <Bot size={32} className="mb-2 text-ink-faint" />
                <p className="text-sm text-ink-muted">
                  Chào bạn! Nói cho mình biết xe bạn đang đi và bạn cần loại phụ kiện gì nhé.
                </p>
              </div>
            ) : (
              messages.map((m) => <ChatBubble key={m.id} message={m} />)
            )}
          </div>

          {/* Quick Prompts - chỉ hiện khi chưa có cuộc hội thoại nào */}
          {messages.length === 0 && <QuickPrompts onPick={(p) => handleSend(p)} />}

          {/* Ô nhập tin nhắn */}
          <div className="flex items-center gap-2 border-t border-asphalt-border p-3">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSend()}
              placeholder="Nhập câu hỏi của bạn..."
              className="flex-1 rounded-full border border-asphalt-border bg-asphalt px-3.5 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-ignition"
            />
            <button
              onClick={() => handleSend()}
              disabled={isStreaming || !input.trim()}
              aria-label="Gửi tin nhắn"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ignition text-asphalt transition disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
