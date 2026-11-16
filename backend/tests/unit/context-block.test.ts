import { buildContextBlock } from "../../src/prompts/system-prompt";

describe("buildContextBlock()", () => {
  it("trả về thông báo rõ ràng khi danh sách sản phẩm rỗng (chống AI bịa sản phẩm)", () => {
    const result = buildContextBlock([]);
    expect(result).toContain("Không tìm thấy sản phẩm nào phù hợp");
  });

  it("liệt kê đầy đủ tên, giá, dòng xe tương thích của từng sản phẩm", () => {
    const result = buildContextBlock([
      {
        name: "Baga sau CNC",
        brand: "DK Moto",
        price: 350000,
        compatible_bikes: [{ brand: "Yamaha", model: "Exciter 155" }],
        score: 0.91,
      },
    ]);

    expect(result).toContain("Baga sau CNC");
    expect(result).toContain("350.000đ");
    expect(result).toContain("Yamaha Exciter 155");
    expect(result).toContain("91%");
  });

  it("hiển thị đúng giá khuyến mãi kèm giá gốc khi sản phẩm có salePrice", () => {
    const result = buildContextBlock([
      {
        name: "Gương lồi chống chói",
        brand: "Rizoma",
        price: 200000,
        salePrice: 150000,
        compatible_bikes: [{ brand: "Honda", model: "Wave Alpha" }],
        score: 0.8,
      },
    ]);

    expect(result).toContain("150.000đ (giảm từ 200.000đ)");
  });

  it("đánh số thứ tự sản phẩm bắt đầu từ 1", () => {
    const result = buildContextBlock([
      { name: "A", brand: "X", price: 1000, compatible_bikes: [], score: 0.5 },
      { name: "B", brand: "Y", price: 2000, compatible_bikes: [], score: 0.4 },
    ]);
    expect(result).toMatch(/1\. A/);
    expect(result).toMatch(/2\. B/);
  });
});

describe("buildContextBlock() - chống AI kể kiến thức ngoài kho", () => {
  it("luôn nhắc lại quy tắc chỉ dùng thông tin trong danh sách, cả khi danh sách rỗng", () => {
    expect(buildContextBlock([])).toContain("chỉ dùng thông tin trong danh sách");
    const withProducts = buildContextBlock([{ name: "A", brand: "X", price: 1000, compatible_bikes: [], score: 0.7 }]);
    expect(withProducts).toContain("chỉ dùng thông tin trong danh sách");
  });
});
