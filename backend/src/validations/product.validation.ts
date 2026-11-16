import { z } from "zod";

const compatibleBikeSchema = z.object({
  brand: z.string().min(1),
  model: z.string().min(1),
  yearFrom: z.number().optional(),
  yearTo: z.number().optional(),
});

export const createProductSchema = z.object({
  body: z.object({
    sku: z.string().min(1, "Vui lòng nhập mã phụ kiện"),
    name: z.string().min(3, "Tên sản phẩm phải có ít nhất 3 ký tự"),
    brand: z.string().min(1),
    category: z.string().min(1, "Vui lòng chọn danh mục"),
    compatible_bikes: z.array(compatibleBikeSchema).min(1, "Cần ít nhất 1 dòng xe tương thích"),
    description: z.string().optional(),
    price: z.number().positive("Giá phải lớn hơn 0"),
    salePrice: z.number().positive().optional(),
    gift: z.string().max(200, "Quà tặng tối đa 200 ký tự").optional(),
    stock: z.number().int().nonnegative(),
  }),
});

export const updateProductSchema = z.object({
  body: createProductSchema.shape.body.partial(),
});

export const listProductQuerySchema = z.object({
  query: z.object({
    bikeModel: z.string().optional(),
    bikeBrand: z.string().optional(),
    minPrice: z.coerce.number().optional(),
    maxPrice: z.coerce.number().optional(),
    categoryId: z.string().optional(),
    search: z.string().max(80).optional(),
    onSale: z.enum(["true", "false"]).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
  }),
});
