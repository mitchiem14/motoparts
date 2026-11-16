import { ChatMessage } from "@/lib/types";
import { ChatProductCard } from "./ChatProductCard";
import { MarkdownText } from "./MarkdownText";

export function ChatBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex flex-col gap-2 ${isUser ? "items-end" : "items-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
          isUser
            ? "rounded-br-sm bg-ignition text-asphalt"
            : "rounded-bl-sm border border-asphalt-border bg-asphalt-raised text-ink"
        }`}
      >
        {/* Hiệu ứng gõ chữ: con trỏ nhấp nháy hiển thị khi tin nhắn còn đang stream (Phần 4) */}
        {/* Tin nhắn của AI hiển thị Markdown (chữ đậm, danh sách); tin nhắn của khách giữ nguyên văn bản */}
        <div className={message.isStreaming ? "typing-caret" : ""}>
          {isUser ? <span className="whitespace-pre-line">{message.content}</span> : <MarkdownText text={message.content} />}
        </div>
      </div>

      {/* Product Card render NGAY trong khung chat khi AI đề xuất sản phẩm - yêu cầu cốt lõi của Phần 5 */}
      {message.products && message.products.length > 0 && (
        <div className="flex w-full gap-2 overflow-x-auto pb-1">
          {message.products.map((p) => (
            <ChatProductCard key={p._id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
