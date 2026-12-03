export interface CategoryBackendDto {
  code: string;
  name: string;
  description?: string | null;
}

export interface IndustryBackendDto {
  code: string;
  name: string;
  description?: string | null;
}

export interface FieldGroupBackendDto {
  id: number;
  name: string;
  fieldCode: string;
}

export interface FieldBackendDto {
  code: string;
  name: string;
  description?: string | null;
  industryCode: string;
  industry?: IndustryBackendDto;
  groups?: FieldGroupBackendDto[];
}

export interface ClubBackendDto {
  code: string;
  nameVi: string;
  nameEn?: string | null;
  shortName?: string | null;
  address?: string | null;
  taxCode?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  fanpage?: string | null;
  foundedDate?: string | null;
  decision?: string | null;
  industry?: string | null;
  field?: string | null;
  market?: string | null;
  memberCount?: number | null;
  contacts?: any[];
  isActive?: boolean;
}

export const initialCertificates: CategoryBackendDto[] = [
  {
    code: "ISO9001",
    name: "Tiêu chuẩn Quản lý Chất lượng ISO 9001:2015",
    description: "Chứng nhận quy trình quản lý chất lượng quốc tế",
  },
  {
    code: "ISO27001",
    name: "Hệ thống Quản lý An toàn Thông tin ISO/IEC 27001",
    description:
      "Chứng nhận tiêu chuẩn quốc tế về bảo mật và an toàn thông tin",
  },
  {
    code: "CMMI3",
    name: "Chứng chỉ CMMI Level 3",
    description: "Mô hình trưởng thành năng lực phát triển phần mềm",
  },
  {
    code: "CC001",
    name: "Chứng chỉ Hurta",
    description:
      "Chứng chỉ tiêu chuẩn kiểm định an toàn và bảo mật hệ thống Hurta",
  },
  {
    code: "CC005",
    name: "ISO 45001",
    description: "Hệ thống quản lý an toàn và sức khỏe nghề nghiệp quốc tế",
  },
  {
    code: "CC52",
    name: "VietGAP",
    description: "Tiêu chuẩn thực hành sản xuất nông nghiệp tốt tại Việt Nam",
  },
];

export const initialOrganizations: CategoryBackendDto[] = [
  {
    code: "VINASA",
    name: "Hiệp hội Phần mềm và Dịch vụ CNTT Việt Nam",
    description:
      "Tổ chức xã hội nghề nghiệp quốc gia của ngành phần mềm và dịch vụ CNTT",
  },
  {
    code: "VNITO",
    name: "Liên minh Doanh nghiệp Xuất khẩu Dịch vụ CNTT Việt Nam",
    description: "Tổ chức xúc tiến thương mại và xuất khẩu công nghệ số",
  },
  {
    code: "TC75",
    name: "Nhà nước",
    description: "Các cơ quan, tổ chức hành chính và đơn vị sự nghiệp công lập",
  },
  {
    code: "TC81",
    name: "Ngoại giao đoàn",
    description: "Đại sứ quán và các cơ quan đại diện ngoại giao thường trú",
  },
  {
    code: "TC69",
    name: "Hiệp hội - Hội ngành nghề",
    description: "Các hiệp hội doanh nghiệp, hội đồng và tổ chức nghề nghiệp",
  },
];

export const initialIndustries: IndustryBackendDto[] = [
  {
    code: "CN001",
    name: "Công nghệ thông tin",
    description: "Mạng, lập trình, dữ liệu và điện toán đám mây",
  },
  {
    code: "VT002",
    name: "Viễn thông & Truyền thông số",
    description: "Hạ tầng mạng 5G, truyền dẫn và viễn thông vệ tinh",
  },
  {
    code: "GD003",
    name: "Giáo dục & Đào tạo Công nghệ",
    description: "Đào tạo nhân lực chất lượng cao ngành công nghệ thông tin",
  },
  {
    code: "TC004",
    name: "Tài chính & Ngân hàng số",
    description:
      "Công nghệ tài chính Fintech, thanh toán số và bảo mật giao dịch",
  },
];

export const initialFields: FieldBackendDto[] = [
  {
    code: "LV001",
    name: "Trí tuệ nhân tạo & Học máy",
    description: "Nghiên cứu ứng dụng GenAI, Computer Vision, NLP",
    industryCode: "CN001",
    industry: {
      code: "CN001",
      name: "Công nghệ thông tin",
    },
    groups: [],
  },
  {
    code: "LV002",
    name: "Sản xuất & Gia công Phần mềm",
    description: "Lập trình ứng dụng, gia công phần mềm cho thị trường quốc tế",
    industryCode: "CN001",
    industry: {
      code: "CN001",
      name: "Công nghệ thông tin",
    },
    groups: [],
  },
  {
    code: "LV003",
    name: "An ninh mạng & Bảo mật thông tin",
    description: "Bảo vệ hệ thống hạ tầng và dữ liệu doanh nghiệp",
    industryCode: "CN001",
    industry: {
      code: "CN001",
      name: "Công nghệ thông tin",
    },
    groups: [],
  },
  {
    code: "LV004",
    name: "Thương mại điện tử & Bán lẻ số",
    description: "Giải pháp chuyển đổi số bán lẻ và sàn giao dịch điện tử",
    industryCode: "CN001",
    industry: {
      code: "CN001",
      name: "Công nghệ thông tin",
    },
    groups: [],
  },
];

export const initialMarkets: CategoryBackendDto[] = [
  {
    code: "TT_VN",
    name: "Thị trường Việt Nam (Nội địa)",
    description: "Phục vụ khách hàng trên toàn lãnh thổ Việt Nam",
  },
  {
    code: "TT_JP",
    name: "Thị trường Nhật Bản",
    description:
      "Thị trường đối tác chiến lược truyền thống về gia công xuất khẩu phần mềm",
  },
  {
    code: "TT_US",
    name: "Thị trường Hoa Kỳ & Bắc Mỹ",
    description: "Thị trường phát triển công nghệ cao và giải pháp SaaS",
  },
  {
    code: "TT_EU",
    name: "Thị trường Châu Âu",
    description: "Thị trường tiêu chuẩn khắt khe về bảo vệ dữ liệu GDPR",
  },
];

export const initialTargetCustomers: CategoryBackendDto[] = [
  {
    code: "KH_SME",
    name: "Doanh nghiệp Vừa và Nhỏ (SME)",
    description:
      "Các doanh nghiệp quy mô nhân sự dưới 200 người và doanh thu dưới 100 tỷ VNĐ",
  },
  {
    code: "KH_LARGE",
    name: "Tập đoàn & Doanh nghiệp Lớn",
    description:
      "Các tập đoàn kinh tế đa ngành, doanh nghiệp niêm yết quy mô lớn",
  },
  {
    code: "KH_GOV",
    name: "Cơ quan Nhà nước & Khối Chính phủ",
    description:
      "Các bộ ban ngành, ủy ban nhân dân và trung tâm hành chính công",
  },
  {
    code: "KH_STARTUP",
    name: "Doanh nghiệp Khởi nghiệp Đổi mới Sáng tạo",
    description:
      "Các công ty công nghệ khởi nghiệp giai đoạn phát triển hạt giống và mở rộng",
  },
];

export const initialClubs: ClubBackendDto[] = [
  {
    code: "CLB0001",
    nameVi: "Câu lạc bộ Giám đốc Công nghệ Thông tin (CIO Club)",
    nameEn: "HCA CIO Club",
    shortName: "CIO-HCA",
    address: "Tòa nhà TMA, CVPM Quang Trung, Quận 12, TP.HCM",
    phone: "02838123456",
    email: "cio@hca.org.vn",
    foundedDate: "2020-03-15T00:00:00Z",
    industry: "Công nghệ thông tin",
    field: "Quản trị công nghệ số",
    market: "Toàn quốc",
    isActive: true,
  },
  {
    code: "CLB0002",
    nameVi: "Câu lạc bộ Trí tuệ Nhân tạo HCA (AI Club)",
    nameEn: "HCA Artificial Intelligence Club",
    shortName: "HCA-AI",
    address: "Đại học Quốc gia TP.HCM, Thủ Đức, TP.HCM",
    phone: "0903123456",
    email: "ai@hca.org.vn",
    foundedDate: "2023-08-20T00:00:00Z",
    industry: "Công nghệ thông tin",
    field: "Trí tuệ nhân tạo, Học máy",
    market: "Toàn cầu",
    isActive: true,
  },
  {
    code: "CLB0003",
    nameVi: "Câu lạc bộ Công nghệ và Khởi nghiệp Số",
    nameEn: "HCA Digital Startup Club",
    shortName: "HCA-Startup",
    address: "224 Điện Biên Phủ, Quận 3, TP.HCM",
    phone: "0908765432",
    email: "startup@hca.org.vn",
    foundedDate: "2024-05-10T00:00:00Z",
    industry: "Thương mại - Dịch vụ",
    field: "Thương mại điện tử",
    market: "Việt Nam",
    isActive: true,
  },
];
