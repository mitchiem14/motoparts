import mongoose from "mongoose";
import { env } from "../config/env";
import Category from "../models/Category.model";
import Product from "../models/Product.model";
import { slugify } from "../utils/slugify";

/**
 * Script seed dữ liệu mẫu - tạo hàng loạt danh mục + sản phẩm phụ kiện xe máy cùng lúc,
 * thay vì phải bấm tay từng sản phẩm một trên trang Admin. Rất hữu ích để có ngay dữ liệu
 * đa dạng cho demo AI Chatbot (cần nhiều sản phẩm/dòng xe khác nhau để RAG có gì mà gợi ý).
 *
 * AN TOÀN CHẠY LẠI NHIỀU LẦN (idempotent): dùng upsert theo sku/slug, chạy lại không tạo trùng.
 *
 * Cách chạy: npm run seed:products
 * Sau khi chạy xong, nhớ chạy tiếp: npm run sync:embeddings (để AI Chatbot "biết" sản phẩm mới)
 */

const CATEGORIES = [
  { name: "Gương chiếu hậu", icon: "🪞" },
  { name: "Baga - Thùng chở đồ", icon: "📦" },
  { name: "Đèn LED", icon: "💡" },
  { name: "Ốp - Tem xe", icon: "🎨" },
  { name: "Yếm - Che nắng mưa", icon: "☂️" },
  { name: "Còi - Chuông xe", icon: "📯" },
  { name: "Kính chắn gió", icon: "🛡️" },
  { name: "Chân chống - Chân chống phụ", icon: "🅿️" },
];

interface SeedProduct {
  sku: string;
  name: string;
  brand: string;
  categoryName: string;
  compatible_bikes: { brand: string; model: string }[];
  price: number;
  salePrice?: number;
  stock: number;
  description: string;
}

const PRODUCTS: SeedProduct[] = [
  // ----- Gương chiếu hậu -----
  {
    sku: "GUONG-001", name: "Gương chiếu hậu chống chói Rizoma", brand: "Rizoma", categoryName: "Gương chiếu hậu",
    compatible_bikes: [{ brand: "Honda", model: "Wave Alpha" }, { brand: "Honda", model: "Wave RSX" }],
    price: 180000, stock: 25, description: "Mặt gương lồi chống chói, tầm nhìn rộng, dễ lắp đặt.",
  },
  {
    sku: "GUONG-002", name: "Gương chiếu hậu thể thao tay ngắn", brand: "K&N", categoryName: "Gương chiếu hậu",
    compatible_bikes: [{ brand: "Yamaha", model: "Exciter 155" }, { brand: "Yamaha", model: "Exciter 150" }],
    price: 250000, salePrice: 199000, stock: 15, description: "Thiết kế thể thao, tay gương ngắn gọn, hợp phong cách naked bike.",
  },
  {
    sku: "GUONG-003", name: "Gương chiếu hậu zin theo xe", brand: "Chính hãng Honda", categoryName: "Gương chiếu hậu",
    compatible_bikes: [{ brand: "Honda", model: "SH Mode" }, { brand: "Honda", model: "SH 150i" }],
    price: 320000, stock: 10, description: "Hàng chính hãng, khớp hoàn hảo theo thiết kế gốc của xe.",
  },

  // ----- Baga - Thùng chở đồ -----
  {
    sku: "BAGA-001", name: "Baga sau CNC chịu lực 20kg", brand: "DK Moto", categoryName: "Baga - Thùng chở đồ",
    compatible_bikes: [{ brand: "Yamaha", model: "Exciter 155" }],
    price: 350000, stock: 20, description: "Chất liệu nhôm CNC, chịu tải tốt, phù hợp chở đồ đi xa.",
  },
  {
    sku: "BAGA-002", name: "Baga trước để đồ tiện lợi", brand: "Motostyle", categoryName: "Baga - Thùng chở đồ",
    compatible_bikes: [{ brand: "Honda", model: "Wave Alpha" }, { brand: "Honda", model: "Wave RSX" }, { brand: "Yamaha", model: "Sirius" }],
    price: 120000, stock: 30, description: "Lắp phía trước, tiện để mũ bảo hiểm hoặc túi đồ nhỏ.",
  },
  {
    sku: "BAGA-003", name: "Thùng chở hàng 40L chống nước", brand: "GIVI", categoryName: "Baga - Thùng chở đồ",
    compatible_bikes: [{ brand: "Honda", model: "Winner X" }, { brand: "Yamaha", model: "Exciter 155" }, { brand: "Suzuki", model: "Raider R150" }],
    price: 890000, salePrice: 750000, stock: 8, description: "Thùng nhựa cứng chống nước, dung tích 40L, phù hợp shipper.",
  },

  // ----- Đèn LED -----
  {
    sku: "DEN-001", name: "Đèn LED pha trợ sáng siêu sáng", brand: "Osram", categoryName: "Đèn LED",
    compatible_bikes: [{ brand: "Honda", model: "Winner X" }, { brand: "Yamaha", model: "Exciter 155" }],
    price: 280000, stock: 18, description: "Ánh sáng trắng 6000K, tăng khả năng quan sát khi đi đêm.",
  },
  {
    sku: "DEN-002", name: "Đèn hậu LED độ nháy theo phanh", brand: "Motostyle", categoryName: "Đèn LED",
    compatible_bikes: [{ brand: "Yamaha", model: "Exciter 155" }, { brand: "Honda", model: "Winner X" }],
    price: 150000, stock: 22, description: "Hiệu ứng nháy khi đạp phanh, tăng độ an toàn khi di chuyển ban đêm.",
  },
  {
    sku: "DEN-003", name: "Đèn xi nhan LED siêu mỏng", brand: "Rizoma", categoryName: "Đèn LED",
    compatible_bikes: [{ brand: "Honda", model: "SH Mode" }, { brand: "Honda", model: "Vision" }, { brand: "Honda", model: "Air Blade" }],
    price: 95000, stock: 40, description: "Thiết kế mỏng gọn, tăng tính thẩm mỹ cho xe tay ga.",
  },

  // ----- Ốp - Tem xe -----
  {
    sku: "OP-001", name: "Bộ tem xe full thân phong cách Repsol", brand: "Motostyle", categoryName: "Ốp - Tem xe",
    compatible_bikes: [{ brand: "Honda", model: "Winner X" }],
    price: 450000, stock: 12, description: "Tem chất lượng cao, chống phai màu, dễ dán, dễ tháo.",
  },
  {
    sku: "OP-002", name: "Ốp gương chiếu hậu carbon", brand: "Rizoma", categoryName: "Ốp - Tem xe",
    compatible_bikes: [{ brand: "Yamaha", model: "Exciter 155" }, { brand: "Yamaha", model: "Exciter 150" }],
    price: 180000, salePrice: 149000, stock: 20, description: "Vân carbon 3D, tăng vẻ ngoài thể thao cho xe.",
  },
  {
    sku: "OP-003", name: "Nắp bình xăng inox chống trầy", brand: "K&N", categoryName: "Ốp - Tem xe",
    compatible_bikes: [{ brand: "Honda", model: "Wave Alpha" }, { brand: "Honda", model: "Wave RSX" }],
    price: 85000, stock: 35, description: "Chất liệu inox 304, chống gỉ, dễ vệ sinh.",
  },

  // ----- Yếm - Che nắng mưa -----
  {
    sku: "YEM-001", name: "Yếm che chân chống nước chống bụi", brand: "DK Moto", categoryName: "Yếm - Che nắng mưa",
    compatible_bikes: [{ brand: "Honda", model: "Wave Alpha" }, { brand: "Honda", model: "Wave RSX" }, { brand: "Yamaha", model: "Sirius" }],
    price: 220000, stock: 25, description: "Chất liệu nhựa dẻo cao cấp, bám sát khung xe, không gây cấn chân.",
  },
  {
    sku: "YEM-002", name: "Kính chắn gió mini phong cách touring", brand: "GIVI", categoryName: "Yếm - Che nắng mưa",
    compatible_bikes: [{ brand: "Yamaha", model: "Exciter 155" }, { brand: "Honda", model: "Winner X" }],
    price: 380000, stock: 10, description: "Giảm cản gió khi chạy tốc độ cao, lắp đặt không khoan đục.",
  },

  // ----- Còi - Chuông xe -----
  {
    sku: "COI-001", name: "Còi sên 2 tầng âm thanh to", brand: "Denso", categoryName: "Còi - Chuông xe",
    compatible_bikes: [{ brand: "Honda", model: "Wave Alpha" }, { brand: "Yamaha", model: "Exciter 155" }, { brand: "Honda", model: "Winner X" }],
    price: 165000, stock: 28, description: "Âm thanh 2 tầng rõ ràng, dễ lắp đặt, tương thích điện áp 12V.",
  },

  // ----- Kính chắn gió -----
  {
    sku: "KINH-001", name: "Kính chắn gió xe tay ga trong suốt", brand: "Motostyle", categoryName: "Kính chắn gió",
    compatible_bikes: [{ brand: "Honda", model: "SH Mode" }, { brand: "Honda", model: "SH 150i" }, { brand: "Honda", model: "Air Blade" }],
    price: 290000, stock: 14, description: "Chất liệu mica trong suốt, giảm gió tạt vào người khi di chuyển.",
  },

  // ----- Chân chống -----
  {
    sku: "CHAN-001", name: "Chân chống phụ (chân chống nghiêng) CNC", brand: "DK Moto", categoryName: "Chân chống - Chân chống phụ",
    compatible_bikes: [{ brand: "Yamaha", model: "Exciter 155" }, { brand: "Honda", model: "Winner X" }, { brand: "Suzuki", model: "Raider R150" }],
    price: 195000, stock: 18, description: "Chất liệu hợp kim nhôm, chắc chắn, chống gỉ sét.",
  },
  {
    sku: "CHAN-002", name: "Chân chống giữa gia cường lò xo đôi", brand: "Chính hãng Honda", categoryName: "Chân chống - Chân chống phụ",
    compatible_bikes: [{ brand: "Honda", model: "Vision" }, { brand: "Honda", model: "Air Blade" }],
    price: 240000, stock: 12, description: "Lò xo đôi giúp dựng/hạ chân chống nhẹ nhàng, bền bỉ hơn zin.",
  },
];

async function main() {
  await mongoose.connect(env.mongoUri);
  console.log("[Seed] Đã kết nối MongoDB\n");

  // ----- Bước 1: Tạo/đảm bảo danh mục tồn tại -----
  const categoryMap = new Map<string, string>(); // name -> _id

  for (const cat of CATEGORIES) {
    const slug = slugify(cat.name);
    const doc = await Category.findOneAndUpdate(
      { slug },
      { name: cat.name, slug, icon: cat.icon },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    categoryMap.set(cat.name, String(doc._id));
    console.log(`  ✓ Danh mục: ${cat.name}`);
  }

  console.log(`\n[Seed] Đã sẵn sàng ${categoryMap.size} danh mục\n`);

  // ----- Bước 2: Tạo/cập nhật sản phẩm (upsert theo SKU - chạy lại không bị trùng) -----
  let created = 0;
  let updated = 0;

  for (const p of PRODUCTS) {
    const categoryId = categoryMap.get(p.categoryName);
    if (!categoryId) {
      console.error(`  ✗ Bỏ qua "${p.name}" - không tìm thấy danh mục "${p.categoryName}"`);
      continue;
    }

    const existing = await Product.findOne({ sku: p.sku });

    await Product.findOneAndUpdate(
      { sku: p.sku },
      {
        sku: p.sku,
        name: p.name,
        slug: slugify(p.name),
        brand: p.brand,
        category: categoryId,
        compatible_bikes: p.compatible_bikes,
        description: p.description,
        price: p.price,
        salePrice: p.salePrice,
        stock: p.stock,
        isActive: true,
        // embeddingUpdatedAt KHÔNG set ở đây - để trống nghĩa là "cần đồng bộ embedding",
        // script sync:embeddings (Phần 4) sẽ tự nhận diện và xử lý các sản phẩm này.
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    if (existing) {
      updated++;
      console.log(`  ↻ Cập nhật: ${p.name}`);
    } else {
      created++;
      console.log(`  ✓ Tạo mới: ${p.name}`);
    }
  }

  console.log(`\n[Seed] Hoàn tất: ${created} sản phẩm mới, ${updated} sản phẩm đã cập nhật`);
  console.log(`[Seed] Bước tiếp theo: chạy "npm run sync:embeddings" để AI Chatbot nhận diện được sản phẩm mới\n`);

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("[Seed] Lỗi nghiêm trọng:", err);
  process.exit(1);
});
