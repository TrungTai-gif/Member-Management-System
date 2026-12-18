/** Cuộn mượt lên đầu trang khi chuyển bước hoặc nộp hồ sơ thành công. */
export const scrollToPageTop = (): void => {
  if (typeof window === "undefined") return;
  if (typeof window.scrollTo === "function") {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  document.documentElement.scrollTop = 0;
};

/** Cuộn tới trường đầu tiên bị lỗi validate hoặc thông báo lỗi đang hiển thị. */
export const scrollToFirstError = (): void => {
  if (typeof window === "undefined") return;
  window.setTimeout(() => {
    const scope = document.querySelector("main") ?? document;
    const invalidEl =
      scope.querySelector('[aria-invalid="true"]') ??
      scope.querySelector('[role="alert"]');
    if (invalidEl && typeof invalidEl.scrollIntoView === "function") {
      invalidEl.scrollIntoView({ behavior: "smooth", block: "center" });
      if (
        invalidEl instanceof HTMLElement &&
        typeof invalidEl.focus === "function"
      ) {
        invalidEl.focus({ preventScroll: true });
      }
      return;
    }
    scrollToPageTop();
  }, 0);
};

export type TierPresentation = {
  badge?: string;
  summary: string;
  benefits: string[];
};

const TIER_PRESENTATIONS: Record<"standard" | "premium" | "platinum", TierPresentation> = {
  standard: {
    summary: "Phù hợp startup, doanh nghiệp nhỏ mới tham gia cộng đồng",
    benefits: [
      "Được bảo vệ quyền lợi chính đáng khi tham gia hoạt động Hội",
      "Được bầu cử, ứng cử vào cơ quan lãnh đạo của Hội",
      "Được giới thiệu tham gia các giải thưởng CNTT-TT thường niên",
      "Tham gia hoạt động xúc tiến thương mại, kết nối giao thương trong nước và quốc tế",
      "Truyền thông tin tức, sự kiện, sản phẩm doanh nghiệp (01 bài/tháng) trên các kênh của Hội",
      "Giảm hoặc miễn phí tham gia các chương trình do Hội tổ chức, phối hợp tổ chức",
    ],
  },
  premium: {
    badge: "Phổ biến",
    summary: "Phù hợp SME và doanh nghiệp muốn tham gia sâu vào hoạt động Hội",
    benefits: [
      "Toàn bộ quyền lợi của hội viên tiêu chuẩn",
      "Kết nối và tham gia các dự án hỗ trợ doanh nghiệp do Hội phối hợp triển khai",
      "Ưu tiên đề xuất làm diễn giả tại các chương trình CNTT-VT-TT của Hội",
      "Được mời gặp gỡ, kết nối với lãnh đạo địa phương, tổ chức trong nước và quốc tế",
      "Đại diện Hội dự các buổi góp ý chính sách với cơ quan quản lý nhà nước",
      "Ưu tiên tiếp cận thông tin, cơ hội đầu tư, mua bán, sáp nhập",
      "Ưu tiên kết nối với các trường đại học, cao đẳng để tuyển dụng nhân sự",
      'Logo doanh nghiệp với danh vị "Đối tác chiến lược" trong 02 sự kiện/năm do HCA tổ chức',
      "Ưu tiên mời phỏng vấn trên truyền thông báo đài trong 02 sự kiện/năm do HCA tổ chức",
    ],
  },
  platinum: {
    summary: "Dành cho doanh nghiệp đồng hành chiến lược cùng HCA",
    benefits: [
      "Toàn bộ quyền lợi của hội viên cao cấp",
      "Ưu tiên mời đón tiếp đối tác, đoàn đại biểu trong và ngoài nước cùng HCA",
      "Ưu tiên mời làm Trưởng các đoàn xúc tiến trong và ngoài nước",
      "Được đề xuất, chủ trì tổ chức chương trình CNTT-VT-TT với danh nghĩa của Hội",
      'Logo doanh nghiệp với danh vị "Đối tác chiến lược" trong 04 sự kiện/năm do HCA tổ chức',
      "Ưu tiên mời phỏng vấn trên truyền thông báo đài trong 04 sự kiện/năm do HCA tổ chức",
      "Được mời gặp gỡ, kết nối với các VVIP qua các chương trình do Hội tổ chức",
      "Được mời giao lưu giải Golf, Tennis cùng C-level các doanh nghiệp IT",
    ],
  },
};

export const INDIVIDUAL_PRESENTATION: TierPresentation = {
  summary:
    "Chuyên gia, giảng viên, nhà nghiên cứu và cá nhân hoạt động trong lĩnh vực CNTT-TT",
  benefits: [
    "Tham dự các sự kiện kết nối, hội thảo chuyên đề định kỳ của HCA",
    "Cập nhật thông tin thị trường, chính sách ngành CNTT-VT-TT",
    "Kết nối cộng đồng chuyên gia và mạng lưới doanh nghiệp hội viên",
    "Giảm hoặc miễn phí tham gia các chương trình do Hội tổ chức, phối hợp tổ chức",
  ],
};

export const getTierPresentation = (
  code?: string | null,
  name?: string | null,
): TierPresentation | null => {
  const codeKey = (code || "").trim().toLowerCase();
  const nameKey = (name || "").trim().toLowerCase();

  if (codeKey === "standard" || nameKey.includes("tiêu chuẩn")) {
    return TIER_PRESENTATIONS.standard;
  }
  if (codeKey === "premium" || nameKey.includes("cao cấp")) {
    return TIER_PRESENTATIONS.premium;
  }
  if (codeKey === "platinum" || nameKey.includes("bạch kim")) {
    return TIER_PRESENTATIONS.platinum;
  }
  return null;
};
