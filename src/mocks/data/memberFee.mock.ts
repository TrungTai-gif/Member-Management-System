export interface MemberFeeBackendDto {
  year: number;
  amountMoney: number;
  userUpdate: string;
  memberLoginCode: string;
  createdDate?: string;
  updatedDate?: string;
}

export interface PaymentBackendDto {
  year: number;
  loginCode: string;
  paymentDate: string;
  amountMoney: number;
  billNumber: string;
  note: string;
  memberName?: string;
  receivedBy?: string;
  receivedByUserName?: string;
}

export interface PaymentStatusDto {
  year: number;
  amountOfMoney: number;
  isPaid: boolean;
}

export interface PaymentSummaryDto {
  loginCode: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  haveToPay: number;
  year?: number;
  amountMoney?: number;
  paymentDate?: string;
  billNumber?: string;
  note?: string;
  memberName?: string;
}

export const initialPaymentSummaries: PaymentSummaryDto[] = [
  {
    loginCode: "BCH01",
    fullName: "TS. Nguyễn Anh Tuấn",
    email: "anhtuan@gmail.com",
    phoneNumber: "0903123456",
    haveToPay: 0,
    year: 2026,
    amountMoney: 2000000,
    paymentDate: "2026-02-18T08:45:00Z",
    billNumber: "HD-HCA-2026-089",
    note: "Nộp hội phí BCH năm 2026",
    memberName: "TS. Nguyễn Anh Tuấn",
  },
  {
    loginCode: "BCH02",
    fullName: "ThS. Lê Thị Phương Thảo",
    email: "phuongthao@gmail.com",
    phoneNumber: "0908765432",
    haveToPay: 2000000,
    year: 2025,
    amountMoney: 1800000,
    paymentDate: "2025-03-05T09:15:00Z",
    billNumber: "HD-HCA-2025-045",
    note: "Chưa nộp hội phí năm 2026",
    memberName: "ThS. Lê Thị Phương Thảo",
  },
  {
    loginCode: "BCH03",
    fullName: "Ông Trần Minh Hoàng",
    email: "minhhoang@gmail.com",
    phoneNumber: "0912345678",
    haveToPay: 0,
    year: 2026,
    amountMoney: 2000000,
    paymentDate: "2026-02-25T15:10:00Z",
    billNumber: "HD-HCA-2026-102",
    note: "Nộp hội phí BCH năm 2026 qua MBBank",
    memberName: "Ông Trần Minh Hoàng",
  },
  {
    loginCode: "DN001",
    fullName: "Công ty Cổ phần Phần mềm FPT",
    email: "contact@fpt-software.com",
    phoneNumber: "02873007575",
    haveToPay: 0,
    year: 2026,
    amountMoney: 2000000,
    paymentDate: "2026-01-15T10:00:00Z",
    billNumber: "HD-HCA-2026-012",
    note: "Nộp hội phí doanh nghiệp 2026",
    memberName: "Công ty Cổ phần Phần mềm FPT",
  },
  {
    loginCode: "DN002",
    fullName: "Tập đoàn Công nghệ CMC",
    email: "info@cmc.com.vn",
    phoneNumber: "02838221568",
    haveToPay: 2000000,
    year: 2025,
    amountMoney: 1800000,
    paymentDate: "2025-02-20T14:00:00Z",
    billNumber: "HD-HCA-2025-019",
    note: "Chưa thanh toán hội phí 2026",
    memberName: "Tập đoàn Công nghệ CMC",
  },
  {
    loginCode: "DN003",
    fullName: "Công ty TNHH Phần mềm DTS",
    email: "support@dts.com.vn",
    phoneNumber: "02839300668",
    haveToPay: 4000000,
    year: 2024,
    amountMoney: 1500000,
    paymentDate: "2024-02-10T11:00:00Z",
    billNumber: "HD-HCA-2024-008",
    note: "Nợ hội phí 2025 và 2026",
    memberName: "Công ty TNHH Phần mềm DTS",
  },
  {
    loginCode: "DT001",
    fullName: "Hội Tin học tỉnh Bình Dương",
    email: "binhduong.ict@gmail.com",
    phoneNumber: "02743822233",
    haveToPay: 0,
    year: 2026,
    amountMoney: 2000000,
    paymentDate: "2026-03-01T09:00:00Z",
    billNumber: "HD-HCA-2026-033",
    note: "Nộp hội phí 2026",
    memberName: "Hội Tin học tỉnh Bình Dương",
  },
];

export interface AdminMemberFeeRecord {
  id: number;
  year: number;
  memberCode: string;
  memberName: string;
  amountMoney: number;
  payingFeeDate: string;
  payingContent: string | null;
  billNumber: string;
  isPaid: boolean;
}

export const initialMemberFees: MemberFeeBackendDto[] = [
  {
    year: 2024,
    amountMoney: 1500000,
    userUpdate: "cuongnv.tg@ut.edu.vn",
    memberLoginCode: "BCH01",
    createdDate: "2024-01-05T08:00:00Z",
    updatedDate: "2024-01-05T08:00:00Z",
  },
  {
    year: 2025,
    amountMoney: 1800000,
    userUpdate: "cuongnv.tg@ut.edu.vn",
    memberLoginCode: "BCH01",
    createdDate: "2025-01-06T08:00:00Z",
    updatedDate: "2025-01-06T08:00:00Z",
  },
  {
    year: 2026,
    amountMoney: 2000000,
    userUpdate: "vophuongnghi@gmail.com",
    memberLoginCode: "BCH02",
    createdDate: "2026-01-08T08:00:00Z",
    updatedDate: "2026-01-08T08:00:00Z",
  },
  {
    year: 2027,
    amountMoney: 2500000,
    userUpdate: "cuongnv.tg@ut.edu.vn",
    memberLoginCode: "BCH01",
    createdDate: "2026-11-20T08:00:00Z",
    updatedDate: "2026-11-20T08:00:00Z",
  },
];

export const initialPayments: PaymentBackendDto[] = [
  {
    year: 2024,
    loginCode: "BCH01",
    paymentDate: "2024-02-15T09:00:00Z",
    amountMoney: 1500000,
    billNumber: "HD-HCA-2024-011",
    note: "Nộp hội phí BCH 2024 qua Vietcombank",
    memberName: "TS. Nguyễn Anh Tuấn",
  },
  {
    year: 2024,
    loginCode: "BCH02",
    paymentDate: "2024-02-20T10:30:00Z",
    amountMoney: 1500000,
    billNumber: "HD-HCA-2024-018",
    note: "Nộp hội phí BCH 2024 qua Techcombank",
    memberName: "ThS. Lê Thị Phương Thảo",
  },
  {
    year: 2025,
    loginCode: "BCH01",
    paymentDate: "2025-02-10T14:00:00Z",
    amountMoney: 1800000,
    billNumber: "HD-HCA-2025-032",
    note: "Nộp hội phí BCH 2025 chuyển khoản",
    memberName: "TS. Nguyễn Anh Tuấn",
  },
  {
    year: 2025,
    loginCode: "BCH02",
    paymentDate: "2025-03-05T09:15:00Z",
    amountMoney: 1800000,
    billNumber: "HD-HCA-2025-045",
    note: "Nộp hội phí BCH 2025 chuyển khoản",
    memberName: "ThS. Lê Thị Phương Thảo",
  },
  {
    year: 2025,
    loginCode: "BCH03",
    paymentDate: "2025-03-12T11:20:00Z",
    amountMoney: 1800000,
    billNumber: "HD-HCA-2025-052",
    note: "Nộp hội phí BCH 2025 trực tiếp văn phòng",
    memberName: "Ông Trần Minh Hoàng",
  },
  {
    year: 2026,
    loginCode: "BCH01",
    paymentDate: "2026-02-18T08:45:00Z",
    amountMoney: 2000000,
    billNumber: "HD-HCA-2026-089",
    note: "Nộp hội phí BCH năm 2026 qua chuyển khoản Vietcombank",
    memberName: "TS. Nguyễn Anh Tuấn",
  },
  {
    year: 2026,
    loginCode: "BCH03",
    paymentDate: "2026-02-25T15:10:00Z",
    amountMoney: 2000000,
    billNumber: "HD-HCA-2026-102",
    note: "Nộp hội phí BCH năm 2026 qua MBBank",
    memberName: "Ông Trần Minh Hoàng",
  },
];
