import type {
  CustomerPartner,
  IndividualPartner,
  Contact as ApiContact,
} from "../../services/generated";

export type PartnerMockItem = (CustomerPartner & {
  industry?: string;
  field?: string;
  unit?: string;
  gender?: string | boolean;
  fullName?: string;
  email?: string;
  position?: string;
  additionalContacts?: ApiContact[];
}) | (IndividualPartner & {
  nameVi?: string;
  nameEn?: string;
  shortName?: string;
  headOffice?: string;
  transactionOffice?: string;
  taxCode?: string;
  website?: string;
  fanpage?: string;
  leaderName?: string;
  leaderPosition?: string;
  leaderPhone?: string;
  leaderGender?: string | boolean;
  leaderEmail?: string;
  contacts?: ApiContact[];
  additionalContacts?: ApiContact[];
});

export const initialPartners: PartnerMockItem[] = [
  {
    loginCode: "DT001",
    cardCode: "THE_DT01",
    nameVi: "Sở Thông tin và Truyền thông TP.HCM",
    nameEn: "Department of Information and Communications of HCMC",
    shortName: "DIC HCMC",
    headOffice: "59 Lý Tự Trọng, Bến Nghé, Quận 1, TP.HCM",
    transactionOffice: "TP.HCM",
    taxCode: "0301234567",
    phone: "02835202727",
    website: "https://ict-hcm.gov.vn",
    leaderName: "Lâm Đình Thắng",
    leaderPosition: "Giám đốc Sở",
    leaderPhone: "0903112233",
    leaderGender: true,
    leaderEmail: "sott@hcm.gov.vn",
    isInternational: false,
    isOperating: true,
    contacts: [
      {
        fullName: "Trần Anh Dũng",
        position: "Phó Chánh Văn phòng",
        phone: "0918223344",
        gender: 0,
        email: "dung.tran@hcm.gov.vn",
      },
    ],
  },
  {
    loginCode: "DT002",
    cardCode: "THE_DT02",
    nameVi: "Hiệp hội Doanh nghiệp Nhật Bản (JBAH)",
    nameEn: "The Japanese Business Association of HCMC",
    shortName: "JBAH",
    headOffice: "Tokyo, Nhật Bản",
    transactionOffice: "Quận 1, TP.HCM",
    taxCode: "0309876543",
    phone: "02838242420",
    website: "https://jbah.info",
    leaderName: "Mizushima Kozo",
    leaderPosition: "Chủ tịch Hiệp hội",
    leaderPhone: "0908889900",
    leaderGender: true,
    leaderEmail: "jbah@jbah.info",
    isInternational: true,
    isOperating: true,
    contacts: [
      {
        fullName: "Takahashi Kenji",
        position: "Tổng thư ký",
        phone: "0909112233",
        gender: 0,
        email: "kenji@jbah.info",
      },
    ],
  },
  {
    loginCode: "DT003",
    cardCode: "THE_DT03",
    nameVi: "Trung tâm Xúc tiến Thương mại và Đầu tư (ITPC)",
    nameEn: "Investment and Trade Promotion Centre of HCMC",
    shortName: "ITPC",
    headOffice: "51 Đinh Tiên Hoàng, Đa Kao, Quận 1, TP.HCM",
    taxCode: "0304567891",
    phone: "02839101309",
    website: "https://itpc.hochiminhcity.gov.vn",
    leaderName: "Trần Phú Lữ",
    leaderPosition: "Giám đốc",
    leaderPhone: "0913998877",
    leaderGender: true,
    leaderEmail: "itpc@itpc.gov.vn",
    isInternational: false,
    isOperating: true,
    contacts: [
      {
        fullName: "Nguyễn Thị Ngọc",
        position: "Trưởng phòng Xúc tiến Đầu tư",
        phone: "0938445566",
        gender: 1,
        email: "ngoc.nguyen@itpc.gov.vn",
      },
    ],
  },
  {
    loginCode: "DT004",
    cardCode: "THE_DT04",
    fullName: "Ông James Anderson",
    position: "Cố vấn cấp cao Đổi mới sáng tạo",
    phone: "0901234567",
    email: "james.anderson@global.com",
    unit: "Đại học Công nghệ Nanyang (Singapore)",
    industry: "education",
    field: "ai",
    isInternational: true,
    isOperating: true,
  },
  {
    loginCode: "DT005",
    cardCode: "THE_DT05",
    fullName: "Bà Nguyễn Thị Thanh Hương",
    position: "Chuyên gia Tư vấn Đầu tư Công nghệ",
    phone: "0909876543",
    email: "huong.nguyen@invest.vn",
    unit: "Quỹ Đầu tư Đổi mới Sáng tạo Quốc gia",
    industry: "it",
    field: "software-dev",
    isInternational: false,
    isOperating: true,
  },
  {
    loginCode: "DT006",
    cardCode: "THE_DT06",
    nameVi: "Tổ chức Hợp tác Quốc tế Đức (GIZ)",
    nameEn: "Deutsche Gesellschaft für Internationale Zusammenarbeit",
    shortName: "GIZ",
    headOffice: "Berlin, Đức",
    transactionOffice: "Hà Nội",
    taxCode: "0103456789",
    phone: "02439363063",
    website: "https://giz.de",
    leaderName: "Jens Schmid-Kreye",
    leaderPosition: "Trưởng đại diện",
    leaderPhone: "0904556677",
    leaderGender: true,
    leaderEmail: "giz-vietnam@giz.de",
    isInternational: true,
    isOperating: false,
    contacts: [
      {
        fullName: "Hoàng Văn Tuấn",
        position: "Điều phối viên dự án",
        phone: "0908123456",
        gender: 0,
        email: "tuan.hoang@giz.de",
      },
    ],
  },
  {
    loginCode: "DT007",
    cardCode: "THE_DT07",
    nameVi: "Hiệp hội Phần mềm và Dịch vụ CNTT Việt Nam (VINASA)",
    nameEn: "Vietnam Software and IT Services Association",
    shortName: "VINASA",
    headOffice: "Tầng 11, Tòa nhà Cung Trí thức, Cầu Giấy, Hà Nội",
    taxCode: "0101567890",
    phone: "02435772336",
    website: "https://vinasa.org.vn",
    leaderName: "Nguyễn Văn Khoa",
    leaderPosition: "Chủ tịch",
    leaderPhone: "0903445566",
    leaderGender: true,
    leaderEmail: "contact@vinasa.org.vn",
    isInternational: false,
    isOperating: true,
    contacts: [
      {
        fullName: "An Thị Mai",
        position: "Phó Tổng Thư ký",
        phone: "0912334455",
        gender: 1,
        email: "mai.an@vinasa.org.vn",
      },
    ],
  },
];
