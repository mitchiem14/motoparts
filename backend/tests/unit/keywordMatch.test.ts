import { extractKeywords, keywordCoverage } from "../../src/utils/keywordMatch";

describe("extractKeywords()", () => {
  it("giữ tên hãng, mã model; bỏ từ thừa, từ quá ngắn và dấu", () => {
    expect(extractKeywords("Baga Givi HRV cho Winner X")).toEqual(["baga", "givi", "hrv", "winner"]);
    expect(extractKeywords("Mình muốn mua áo giáp bảo hộ")).toEqual(["ao", "giap", "bao", "ho"]);
  });
});

describe("keywordCoverage()", () => {
  const product = {
    name: "Thùng chở hàng 40L chống nước",
    brand: "GIVI",
    sku: "BAGA-003",
    compatible_bikes: [{ brand: "Honda", model: "Winner X" }],
  };

  it("tính tỉ lệ từ khóa khớp tên, hãng, SKU, dòng xe (không phân biệt dấu)", () => {
    expect(keywordCoverage(["givi", "winner"], product)).toBe(1);
    expect(keywordCoverage(["givi", "hrv", "winner", "baga"], product)).toBe(0.75); // baga khớp SKU, hrv thì không
    expect(keywordCoverage(["thung", "cho"], product)).toBe(1);
  });

  it("từ ngắn phải khớp nguyên từ, không khớp nhầm trong từ khác", () => {
    expect(keywordCoverage(["ao"], { name: "Bao tay chống nước", brand: "X" })).toBe(0);
    expect(keywordCoverage(["ao"], { name: "Áo giáp bảo hộ", brand: "X" })).toBe(1);
  });

  it("trả 0 khi không có từ khóa", () => {
    expect(keywordCoverage([], product)).toBe(0);
  });
});
