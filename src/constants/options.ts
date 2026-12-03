export interface Option {
  label: string;
  value: string;
}

export { genderOptions } from "../types/typesCustomer";

export const yesNoOptions: Option[] = [
  { label: "Có", value: "yes" },
  { label: "Không", value: "no" },
];

export const activeOptions: Option[] = [
  { label: "Đang hoạt động", value: "active" },
  { label: "Ngưng hoạt động", value: "inactive" },
];

export const memberTypeOptions: Option[] = [
  { value: "1", label: "Ban chấp hành" },
  { value: "2", label: "Khách hàng doanh nghiệp" },
  { value: "3", label: "Khách hàng cá nhân" },
  { value: "4", label: "Đối tác doanh nghiệp" },
  { value: "5", label: "Đối tác cá nhân" },
];

export const sizeOptions: Option[] = [
  { label: "50 - 100 người", value: "50-100" },
  { label: "100 - 200 người", value: "100-200" },
  { label: "200 - 500 người", value: "200-500" },
  { label: "Trên 500 người", value: "500+" },
];

export const industryOptions: Option[] = [
  { label: "Công nghệ thông tin", value: "it" },
  { label: "Giáo dục - Đào tạo", value: "education" },
  { label: "Tài chính - Ngân hàng", value: "finance" },
  { label: "Sản xuất", value: "manufacturing" },
  { label: "Thương mại - Dịch vụ", value: "commerce" },
];

export const fieldOptions: Option[] = [
  {
    label: "Quản trị - vận hành/Phần mềm văn phòng điện tử",
    value: "admin-software",
  },
  { label: "Phát triển phần mềm", value: "software-dev" },
  { label: "An ninh mạng", value: "cyber-security" },
  { label: "Thương mại điện tử", value: "e-commerce" },
  { label: "Trí tuệ nhân tạo", value: "ai" },
];

export const marketOptions: Option[] = [
  { label: "Giao thông vận tải", value: "transport" },
  { label: "Logistics", value: "logistics" },
  { label: "Nông nghiệp", value: "agriculture" },
  { label: "Y tế", value: "healthcare" },
  { label: "Giáo dục", value: "education" },
];

export const targetCustomerOptions: Option[] = [
  { label: "Doanh nghiệp vừa và nhỏ", value: "sme" },
  { label: "Doanh nghiệp lớn", value: "large" },
  { label: "Doanh nghiệp khởi nghiệp", value: "startup" },
  { label: "Cơ quan nhà nước", value: "government" },
];

export const certificateOptions: Option[] = [
  { label: "ISO 9001", value: "iso9001" },
  { label: "ISO 27001", value: "iso27001" },
  { label: "CMMI", value: "cmmi" },
];

export const boardTitleOptions: Option[] = [
  { label: "Chủ tịch", value: "chairman" },
  { label: "Phó chủ tịch", value: "vice-chairman" },
  { label: "Thư ký", value: "secretary" },
  { label: "Ủy viên", value: "member" },
];

export const boardTermOptions: Option[] = [
  { label: "Nhiệm kỳ 1", value: "term-1" },
  { label: "Nhiệm kỳ 2", value: "term-2" },
  { label: "Nhiệm kỳ 3", value: "term-3" },
];

const PROVINCE_NAMES = [
  "An Giang",
  "Bà Rịa - Vũng Tàu",
  "Bắc Giang",
  "Bắc Kạn",
  "Bạc Liêu",
  "Bắc Ninh",
  "Bến Tre",
  "Bình Định",
  "Bình Dương",
  "Bình Phước",
  "Bình Thuận",
  "Cà Mau",
  "Cao Bằng",
  "Đắk Lắk",
  "Đắk Nông",
  "Điện Biên",
  "Đồng Nai",
  "Đồng Tháp",
  "Gia Lai",
  "Hà Giang",
  "Hà Nam",
  "Hà Tĩnh",
  "Hải Dương",
  "Hậu Giang",
  "Hòa Bình",
  "Hưng Yên",
  "Khánh Hòa",
  "Kiên Giang",
  "Kon Tum",
  "Lai Châu",
  "Lâm Đồng",
  "Lạng Sơn",
  "Lào Cai",
  "Long An",
  "Nam Định",
  "Nghệ An",
  "Ninh Bình",
  "Ninh Thuận",
  "Phú Thọ",
  "Phú Yên",
  "Quảng Bình",
  "Quảng Nam",
  "Quảng Ngãi",
  "Quảng Ninh",
  "Quảng Trị",
  "Sóc Trăng",
  "Sơn La",
  "Tây Ninh",
  "Thái Bình",
  "Thái Nguyên",
  "Thanh Hóa",
  "Thừa Thiên Huế",
  "Tiền Giang",
  "Trà Vinh",
  "Tuyên Quang",
  "Vĩnh Long",
  "Vĩnh Phúc",
  "Yên Bái",
];

export const addressOptions: Option[] = [
  { label: "Hà Nội", value: "Hà Nội" },
  { label: "TP. Hồ Chí Minh", value: "TP.HCM" },
  { label: "Đà Nẵng", value: "Đà Nẵng" },
  { label: "Cần Thơ", value: "Cần Thơ" },
  { label: "Hải Phòng", value: "Hải Phòng" },
  ...PROVINCE_NAMES.map((name) => ({ label: name, value: name })),
];

export const committeeMemberTermOptions: Option[] = Array.from(
  { length: 12 },
  (_, index) => ({ label: `NK ${index + 1}`, value: `NK ${index + 1}` }),
);

export const committeeMemberAttendanceOptions: Option[] = [
  { label: "Có", value: "yes" },
  { label: "Không", value: "no" },
];

export const committeeMemberActivityOptions: Option[] = [
  { label: "Đang hoạt động", value: "active" },
  { label: "Ngưng hoạt động", value: "inactive" },
];

export const yearOptions: Option[] = [
  { label: "Tất cả", value: "" },
  ...[2022, 2021, 2020, 2019, 2018, 2017].map((year) => ({
    label: String(year),
    value: String(year),
  })),
];
