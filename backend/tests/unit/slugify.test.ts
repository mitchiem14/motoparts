import { slugify } from "../../src/utils/slugify";

describe("slugify()", () => {
  it("chuyển tiếng Việt có dấu thành slug không dấu", () => {
    expect(slugify("Gương chiếu hậu")).toBe("guong-chieu-hau");
  });

  it("chuyển chữ đ/Đ thành d", () => {
    expect(slugify("Đèn LED Điện")).toBe("den-led-dien");
  });

  it("loại bỏ ký tự đặc biệt và khoảng trắng thừa", () => {
    expect(slugify("Baga sau (chính hãng) 100%")).toBe("baga-sau-chinh-hang-100");
  });

  it("không để dấu gạch ngang ở đầu/cuối chuỗi", () => {
    expect(slugify("  Ốp gương  ")).toBe("op-guong");
  });
});
