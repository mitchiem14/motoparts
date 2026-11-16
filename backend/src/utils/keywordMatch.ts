import { stripVietnameseAccents } from "./vietnameseRegex";

// Từ phổ biến trong câu hỏi mua hàng nhưng không giúp xác định sản phẩm (đã bỏ dấu, viết thường)
const STOPWORDS = new Set([
  "cho", "xe", "cua", "cai", "loai", "mua", "tim", "muon", "can", "co", "khong", "ban", "shop", "minh",
  "gia", "bao", "nhieu", "va", "la", "hay", "nao", "gi", "tu", "van", "nen", "dang", "duoc", "the", "nhe",
  "oi", "voi", "em", "di", "de", "ma", "da", "se", "bi", "ai", "vi", "mot", "nhung", "cac", "nay", "kia", "that", "rat", "hoi", "xin", "giup",
]);

// Trích các từ khóa đáng chú ý từ câu hỏi: bỏ dấu, bỏ từ thừa, bỏ từ quá ngắn (VD chữ "x" của "Winner X"
// sẽ khớp với mọi thứ); từ 2 ký tự như "áo" vẫn được giữ). Mã/tên hãng như "givi", "hrv", "winner" được giữ lại vì chính chúng xác định sản phẩm.
export function extractKeywords(question: string): string[] {
  const words = stripVietnameseAccents(question)
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  return [...new Set(words.filter((w) => w.length >= 2 && !STOPWORDS.has(w)))].slice(0, 8);
}

// Tỉ lệ từ khóa xuất hiện trong tên / hãng / SKU / dòng xe của sản phẩm (0 - 1)
export function keywordCoverage(
  keywords: string[],
  product: { name: string; brand: string; sku?: string; compatible_bikes?: Array<{ brand: string; model: string }> }
): number {
  if (keywords.length === 0) return 0;
  const haystack = stripVietnameseAccents(
    [product.name, product.brand, product.sku ?? "", ...(product.compatible_bikes ?? []).map((b) => `${b.brand} ${b.model}`)].join(" ")
  ).toLowerCase();
  const words = new Set(haystack.split(/[^a-z0-9]+/));
  // Từ ngắn (<= 2 ký tự) phải khớp nguyên từ, nếu không "ao" sẽ khớp nhầm trong "bao"
  const hits = keywords.filter((k) => (k.length <= 2 ? words.has(k) : haystack.includes(k))).length;
  return hits / keywords.length;
}
