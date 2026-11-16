import React from "react";

// Hiển thị Markdown cơ bản trong khung chat: **đậm**, `mã`, danh sách gạch đầu dòng / đánh số, tiêu đề.
// Gemini hay trả lời kiểu Markdown dù prompt yêu cầu văn bản thuần, nên frontend phải tự hiển thị đẹp thay vì để lộ dấu **.
// Viết bằng React element (không dùng dangerouslySetInnerHTML) nên nội dung từ AI không thể chèn HTML/script.

function renderInline(text: string): React.ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.length > 4 && part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.length > 2 && part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={i} className="rounded bg-asphalt px-1 font-mono text-[0.85em]">
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

const BULLET = /^\s*[*\-•]\s+(.*)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.*)$/;
const HEADING = /^\s*#{1,6}\s+(.*)$/;

export function MarkdownText({ text }: { text: string }) {
  const lines = text.split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim() || /^\s*-{3,}\s*$/.test(line)) {
      i++;
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      blocks.push(
        <p key={i} className="font-semibold">
          {renderInline(heading[1])}
        </p>
      );
      i++;
      continue;
    }

    const isBullet = BULLET.test(line);
    const isNumbered = NUMBERED.test(line);
    if (isBullet || isNumbered) {
      // Gom các dòng liên tiếp cùng kiểu thành 1 danh sách
      const matcher = isBullet ? BULLET : NUMBERED;
      const items: React.ReactNode[] = [];
      while (i < lines.length && matcher.test(lines[i])) {
        items.push(<li key={i}>{renderInline(lines[i].match(matcher)![1])}</li>);
        i++;
      }
      blocks.push(
        isBullet ? (
          <ul key={`ul-${i}`} className="list-inside list-disc space-y-0.5">
            {items}
          </ul>
        ) : (
          <ol key={`ol-${i}`} className="list-inside list-decimal space-y-0.5">
            {items}
          </ol>
        )
      );
      continue;
    }

    blocks.push(<p key={i}>{renderInline(line)}</p>);
    i++;
  }

  return <div className="flex flex-col gap-1.5">{blocks}</div>;
}
