import User from "../../src/models/User.model";
import Category from "../../src/models/Category.model";
import Product from "../../src/models/Product.model";
import { generateAccessToken } from "../../src/utils/token.util";

export const shippingAddress = {
  fullName: "Nguyen Van A",
  phone: "0901234567",
  province: "TP.HCM",
  district: "Quan 1",
  ward: "Phuong Ben Nghe",
  detail: "123 Nguyen Hue",
};

export async function createUserWithToken(role: "admin" | "customer", email: string) {
  const user = await User.create({ name: role === "admin" ? "Admin" : "Khach Hang", email, password: "123456", role });
  const token = generateAccessToken({ userId: String(user._id), role });
  return { user, token };
}

export async function createProduct(overrides: Record<string, any> = {}) {
  const category = (await Category.findOne({ slug: "baga" })) ?? (await Category.create({ name: "Baga", slug: "baga" }));
  return Product.create({
    sku: `SKU${Math.floor(Math.random() * 1e6)}`,
    name: "Baga sau CNC",
    slug: `baga-sau-cnc-${Math.floor(Math.random() * 1e6)}`,
    brand: "DK Moto",
    category: category._id,
    compatible_bikes: [{ brand: "Yamaha", model: "Exciter 155" }],
    price: 350000,
    stock: 10,
    ...overrides,
  });
}
