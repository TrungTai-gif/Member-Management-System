import type {
  EnterpriseCustomer,
  IndividualCustomer,
} from "../types/typesCustomer";
import {
  boardTermOptions,
  boardTitleOptions,
  fieldOptions,
  industryOptions,
} from "../constants/options";
import {
  emptyContact,
  emptyEnterprise,
  emptyIndividual,
} from "../constants/initialValues";

export { emptyContact, emptyEnterprise, emptyIndividual };

const pick = <T>(items: T[], index: number): T => items[index % items.length];
const phoneOf = (n: number) => `0987${String(100000 + n * 37).slice(-6)}`;
const letterOf = (n: number) => String.fromCharCode(65 + ((n - 1) % 26));

// Tạo khách hàng cá nhân mẫu phục vụ dữ liệu tài trợ giả lập.
const makeIndividual = (n: number): IndividualCustomer => {
  const code = `HCA_CN${String(n).padStart(3, "0")}`;
  const dob = `${String((n % 28) + 1).padStart(2, "0")}/10/${1980 + (n % 20)}`;
  const unit = `Công ty TNHH MTV ${letterOf(n)}`;
  return {
    ...emptyIndividual(),
    loginCode: code,
    cardCode: String(n),
    fullName: `Nguyễn Văn ${letterOf(n)}`,
    position: pick(["Giám đốc", "Kế toán", "Trưởng phòng", "Nhân viên"], n),
    birthday: dob,
    gender: "",
    phone: phoneOf(n),
    email: `nguyenvan${letterOf(n).toLowerCase()}@gmail.com`,
    unit,
    industry: pick(industryOptions, n).value,
    field: pick(fieldOptions, n).value,
    isBoard: n % 4 === 0 ? "no" : "yes",
    boardTitle: pick(boardTitleOptions, n).value,
    boardTerm: pick(boardTermOptions, n).value,
    isActive: n % 3 !== 0,
  };
};

export const mockEnterprises: EnterpriseCustomer[] = [
  {
    ...emptyEnterprise(),
    loginCode: "DN001",
    cardCode: "CARD001",
    nameVi: "Công ty Cổ phần Giải pháp Công nghệ Việt",
    nameEn: "Viet Technology Solutions Joint Stock Company",
    shortName: "VietTech",
    headOffice: "Tòa nhà Innovation, Cầu Giấy, Hà Nội",
    taxCode: "0102030405",
    phone: "02431234567",
    email: "contact@viettech.vn",
    industry: "it",
    field: "software-dev",
    isActive: true,
  },
  {
    ...emptyEnterprise(),
    loginCode: "DN002",
    cardCode: "CARD002",
    nameVi: "Tập đoàn Đầu tư & Phát triển Đông Đô",
    nameEn: "Dong Do Investment & Development Group",
    shortName: "DongDo Group",
    headOffice: "Quận 1, TP. Hồ Chí Minh",
    taxCode: "0304050607",
    phone: "02839876543",
    email: "info@dongdo.vn",
    industry: "finance",
    field: "admin-software",
    isActive: true,
  },
];

export const mockIndividuals: IndividualCustomer[] = [
  {
    ...makeIndividual(1),
    position: "Giám đốc",
    birthday: "26/10/2000",
    phone: "0987784747",
    industry: "it",
    field: "admin-software",
    isBoard: "yes",
    boardTitle: "secretary",
    boardTerm: "term-1",
    isActive: true,
  },
  ...Array.from({ length: 15 }, (_, i) => makeIndividual(i + 2)),
];

type StoreState = {
  enterprises: EnterpriseCustomer[];
  individuals: IndividualCustomer[];
};

// Lấy danh sách khách hàng doanh nghiệp và cá nhân mẫu cho các module giả lập.
export const getCustomersState = (): StoreState => ({
  enterprises: mockEnterprises,
  individuals: mockIndividuals,
});
