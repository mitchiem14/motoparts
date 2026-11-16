import request from "supertest";
import app from "../../src/app";
import { connectTestDB, clearTestDB, closeTestDB } from "../dbHandler";
import { createProduct } from "../helpers/fixtures";
import { buildVietnameseRegex } from "../../src/utils/vietnameseRegex";

beforeAll(async () => connectTestDB());
afterEach(async () => clearTestDB());
afterAll(async () => closeTestDB());

const names = async (query: string) => {
  const res = await request(app).get(`/api/products?${query}`);
  expect(res.status).toBe(200);
  return res.body.data.map((p: any) => p.name) as string[];
};

describe("Tìm kiếm sản phẩm theo từ khóa", () => {
  it("không phân biệt dấu và hoa thường, hỗ trợ gõ dở từ", async () => {
    await createProduct({ name: "Áo giáp bảo hộ Komine", sku: "AG1", slug: "ao-giap" });
    await createProduct({ name: "Baga sau CNC", sku: "BG1", slug: "baga" });

    expect(await names("search=ao%20giap")).toEqual(["Áo giáp bảo hộ Komine"]);
    expect(await names("search=%C3%81O")).toEqual(["Áo giáp bảo hộ Komine"]); // gõ "ÁO" có dấu
    expect(await names("search=bag")).toEqual(["Baga sau CNC"]);
  });

  it("nhiều từ phải cùng khớp (AND), tìm được theo dòng xe, hãng và SKU", async () => {
    await createProduct({ name: "Baga sau CNC", sku: "BG-EX1", slug: "b1", compatible_bikes: [{ brand: "Yamaha", model: "Exciter 155" }] });
    await createProduct({ name: "Baga sau nhôm", sku: "BG-WV1", slug: "b2", compatible_bikes: [{ brand: "Honda", model: "Wave Alpha" }] });

    expect(await names("search=baga%20exciter")).toEqual(["Baga sau CNC"]);
    expect(await names("search=wave")).toEqual(["Baga sau nhôm"]);
    expect(await names("search=bg-ex1")).toEqual(["Baga sau CNC"]);
    expect(await names("search=baga%20honda%20exciter")).toEqual([]);
  });

  it("ký tự đặc biệt của regex không làm hỏng truy vấn", async () => {
    await createProduct({ name: "Gương (tròn) 8mm", sku: "G1", slug: "g1" });
    expect(await names("search=%28tr")).toEqual(["Gương (tròn) 8mm"]);
    expect(await names("search=.*")).toEqual([]);
  });

  it("lọc onSale chỉ lấy sản phẩm đang giảm giá", async () => {
    await createProduct({ name: "Có giảm giá", sku: "S1", slug: "s1", price: 300000, salePrice: 250000 });
    await createProduct({ name: "Giá thường", sku: "S2", slug: "s2", price: 300000 });
    expect(await names("onSale=true")).toEqual(["Có giảm giá"]);
  });

  it("buildVietnameseRegex khớp mọi biến thể dấu của cùng một từ", () => {
    const rx = buildVietnameseRegex("duong");
    expect(rx.test("Đường")).toBe(true);
    expect(rx.test("DUONG")).toBe(true);
    expect(rx.test("dướng")).toBe(true);
    expect(rx.test("dung")).toBe(false);
  });
});
