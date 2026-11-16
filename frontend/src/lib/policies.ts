import { StoreConfig } from "./types";

export interface PolicySection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
}

export type PolicyIcon = "gift" | "return" | "cancel" | "truck";

export interface Policy {
  slug: string;
  title: string;
  summary: string;
  icon: PolicyIcon;
  sections: PolicySection[];
}

const money = (n: number) => n.toLocaleString("vi-VN") + "đ";

// Nội dung các trang chính sách. Mọi con số (ngày đổi trả, mốc quà tặng, phí ship, hotline...) lấy từ
// StoreConfig do backend cung cấp để luôn khớp với hành vi thật của hệ thống.
// Các điều khoản mang tính thương mại (thời hạn hoàn tiền, ai trả phí gửi hàng) là mẫu - chủ cửa hàng nên rà soát lại.
export function buildPolicies(cfg: StoreConfig): Policy[] {
  const gifts = cfg.giftRules.map((r) => `Đơn hàng từ ${money(r.minOrder)}: tặng ${r.gift}.`);

  return [
    {
      slug: "qua-tang-uu-dai",
      title: "Chính sách quà tặng và ưu đãi",
      summary: "Mua hàng được tặng gì, cách dùng mã giảm giá và các điều kiện đi kèm.",
      icon: "gift",
      sections: [
        {
          heading: "1. Quà tặng theo giá trị đơn hàng",
          paragraphs: [
            "Đơn hàng đạt mốc giá trị dưới đây sẽ được tặng quà tự động, không cần nhập mã. Mỗi đơn chỉ nhận quà của mốc cao nhất đạt được.",
          ],
          bullets: gifts,
        },
        {
          heading: "2. Quà tặng kèm theo sản phẩm",
          paragraphs: [
            "Một số sản phẩm có quà tặng kèm riêng, hiển thị bằng nhãn \"Quà tặng kèm\" trên thẻ sản phẩm và trang chi tiết. Quà này được ghi vào đơn hàng của bạn ngay khi đặt mua.",
          ],
        },
        {
          heading: "3. Mã giảm giá",
          bullets: [
            "Nhập mã tại ô \"Mã giảm giá\" ở trang thanh toán rồi bấm Áp dụng để xem số tiền được giảm trước khi đặt hàng.",
            "Mỗi đơn hàng chỉ dùng 1 mã. Các mã không cộng dồn với nhau.",
            "Mỗi mã có thể có giá trị đơn tối thiểu, hạn sử dụng và số lượt dùng giới hạn; hệ thống sẽ báo rõ lý do nếu mã không dùng được.",
            "Mã giảm theo % có thể có mức giảm tối đa. Mã miễn phí vận chuyển sẽ đưa phí ship về 0đ.",
            "Giá trị đơn để xét quà tặng được tính trên tiền hàng, trước khi trừ mã giảm giá.",
          ],
        },
        {
          heading: "4. Khi hủy đơn hoặc đổi trả",
          paragraphs: [
            "Nếu bạn hủy đơn, lượt dùng mã giảm giá của đơn đó được hoàn lại để bạn có thể dùng cho đơn khác (nếu mã còn hạn). Quà tặng đã giao kèm sản phẩm cần được hoàn trả cùng sản phẩm khi trả hàng.",
          ],
        },
      ],
    },
    {
      slug: "doi-tra",
      title: "Chính sách đổi trả hàng lỗi",
      summary: `Đổi hoặc trả trong ${cfg.returnWindowDays} ngày khi hàng lỗi, giao sai hoặc hư hỏng khi vận chuyển.`,
      icon: "return",
      sections: [
        {
          heading: "1. Điều kiện được đổi trả",
          paragraphs: [`Bạn gửi yêu cầu trong vòng ${cfg.returnWindowDays} ngày kể từ khi đơn hàng được xác nhận hoàn tất, với một trong các lý do:`],
          bullets: [
            "Hàng bị lỗi do nhà sản xuất (cong vênh, nứt vỡ, không hoạt động...).",
            "Cửa hàng giao sai sản phẩm so với đơn đặt.",
            "Hàng bị hư hỏng trong quá trình vận chuyển.",
            "Sản phẩm không đúng như mô tả (ví dụ không tương thích dòng xe đã ghi trên trang sản phẩm).",
          ],
        },
        {
          heading: "2. Trường hợp không áp dụng",
          bullets: [
            "Đổi ý, không còn nhu cầu sau khi đã nhận hàng (nếu chưa nhận hàng, bạn có thể hủy đơn - xem Chính sách hủy đơn).",
            "Hàng hư hỏng do lắp đặt sai cách, va chạm, tai nạn hoặc sử dụng sai mục đích.",
            "Quá thời hạn đổi trả hoặc không còn nguyên vẹn các phụ kiện, quà tặng đi kèm.",
          ],
        },
        {
          heading: "3. Quy trình",
          bullets: [
            "Vào Đơn hàng của tôi, mở đơn đã hoàn tất và bấm \"Gửi yêu cầu\".",
            "Chọn sản phẩm, lý do, chọn đổi hàng hoặc trả hàng hoàn tiền và mô tả tình trạng hàng.",
            "Cửa hàng xem xét và phản hồi trong mục \"Yêu cầu đổi trả\". Nếu bị từ chối, bạn sẽ nhận được lý do cụ thể.",
            "Khi được duyệt, làm theo hướng dẫn của cửa hàng để gửi hàng về. Sau khi kiểm tra, cửa hàng gửi hàng đổi hoặc hoàn tiền và đóng yêu cầu.",
          ],
        },
        {
          heading: "4. Lưu ý",
          paragraphs: [
            "Mỗi sản phẩm chỉ được gửi yêu cầu tối đa bằng số lượng đã mua. Yêu cầu đã bị từ chối không tính vào số lượng này, bạn có thể gửi lại kèm mô tả rõ hơn.",
          ],
        },
      ],
    },
    {
      slug: "huy-don",
      title: "Chính sách hủy đơn hàng",
      summary: "Đổi ý phút chót vẫn được hủy miễn phí khi đơn chưa bàn giao cho đơn vị vận chuyển.",
      icon: "cancel",
      sections: [
        {
          heading: "1. Khi nào được tự hủy đơn",
          paragraphs: [
            "Bạn tự hủy được đơn hàng khi đơn đang ở trạng thái \"Chờ xác nhận\" hoặc \"Đã xác nhận\", tức là cửa hàng chưa bàn giao cho đơn vị vận chuyển. Việc hủy hoàn toàn miễn phí.",
          ],
        },
        {
          heading: "2. Khi nào không hủy được",
          bullets: [
            "Đơn đang giao: hàng đã rời kho nên không thể hủy trên hệ thống. Bạn có thể từ chối nhận hàng hoặc liên hệ hotline để được hỗ trợ.",
            "Đơn đã hoàn tất: nếu hàng gặp lỗi, vui lòng dùng Chính sách đổi trả.",
          ],
        },
        {
          heading: "3. Cách hủy",
          bullets: [
            "Vào Đơn hàng của tôi, mở đơn cần hủy và bấm \"Hủy đơn hàng\".",
            "Chọn hoặc nhập lý do rồi xác nhận. Hành động không thể hoàn tác.",
          ],
        },
        {
          heading: "4. Sau khi hủy",
          bullets: [
            "Hàng trong đơn được hoàn về kho, mã giảm giá (nếu có) được hoàn lại lượt dùng.",
            "Đơn đã thanh toán chuyển khoản sẽ chuyển sang \"Chờ hoàn tiền\", cửa hàng liên hệ và hoàn lại số tiền đã thanh toán.",
            "Cửa hàng cũng có thể chủ động hủy đơn trong trường hợp hết hàng thực tế hoặc không liên lạc được với khách; lý do sẽ hiển thị trong chi tiết đơn.",
          ],
        },
      ],
    },
    {
      slug: "van-chuyen-thanh-toan",
      title: "Chính sách vận chuyển và thanh toán",
      summary: `Phí vận chuyển ${money(cfg.shippingFee)} mỗi đơn, thanh toán khi nhận hàng hoặc chuyển khoản.`,
      icon: "truck",
      sections: [
        {
          heading: "1. Phí vận chuyển",
          paragraphs: [
            `Phí vận chuyển cố định ${money(cfg.shippingFee)} cho mỗi đơn hàng trên toàn quốc. Dùng mã miễn phí vận chuyển ở trang thanh toán để được giảm phí này.`,
          ],
        },
        {
          heading: "2. Phương thức thanh toán",
          bullets: [
            "Thanh toán khi nhận hàng (COD).",
            "Chuyển khoản ngân hàng qua mã VietQR hiển thị sau khi đặt hàng; cửa hàng xác nhận thủ công khi nhận được tiền.",
            "VNPay, MoMo: sắp ra mắt.",
          ],
        },
        {
          heading: "3. Theo dõi đơn hàng",
          paragraphs: [
            "Trạng thái đơn được cập nhật trong mục Đơn hàng của tôi: Chờ xác nhận, Đã xác nhận, Đang giao, Hoàn tất.",
          ],
        },
      ],
    },
  ];
}
