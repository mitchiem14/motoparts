// Tạo RegExp tìm kiếm KHÔNG phân biệt dấu tiếng Việt: gõ "ao giap" vẫn ra "Áo giáp".
// Cách làm: bỏ dấu từ khóa, rồi thay mỗi nguyên âm bằng một lớp ký tự chứa mọi biến thể có dấu.
// Ưu điểm so với $text index: tìm được từ khóa gõ dở ("bag" -> "Baga") và không cần thêm trường mới.

const VOWEL_CLASSES: Record<string, string> = {
  a: "aàáạảãâầấậẩẫăằắặẳẵ",
  e: "eèéẹẻẽêềếệểễ",
  i: "iìíịỉĩ",
  o: "oòóọỏõôồốộổỗơờớợởỡ",
  u: "uùúụủũưừứựửữ",
  y: "yỳýỵỷỹ",
  d: "dđ",
};

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function stripVietnameseAccents(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export function buildVietnameseRegex(keyword: string): RegExp {
  const base = stripVietnameseAccents(keyword).toLowerCase();
  let pattern = "";
  for (const ch of base) {
    const cls = VOWEL_CLASSES[ch];
    pattern += cls ? `[${cls}${cls.toUpperCase()}]` : escapeRegex(ch);
  }
  return new RegExp(pattern, "i");
}

// Tách câu tìm kiếm thành tối đa 5 từ - mỗi từ phải khớp ít nhất 1 trường (AND giữa các từ)
export function tokenizeSearch(query: string): string[] {
  return query
    .trim()
    .slice(0, 80)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 5);
}
