export type MembershipFeeStatus = "pending" | "completed";

export type MembershipFeeRecord = {
  id: string;
  customerId: string;
  customerName: string;
  year: number;
  amount: number;
  status: MembershipFeeStatus;
  recordedDate: string;
  paidDate?: string;
  content?: string;
  attachments?: File[];
};

export type MembershipFeeCustomer = {
  id: string;
  name: string;
  code: string;
  email: string;
};

export type MembershipFeeYear = {
  year: number;
  amount: number;
  status: MembershipFeeStatus;
  pendingAmount: number;
  pendingRecordIds: string[];
};

export type MembershipFeePayment = {
  customerId: string;
  paidDate: string;
  content: string;
  debtRecordIds: string[];
  advanceYears: number;
  attachments: File[];
};

// Dữ liệu hội phí tổng hợp theo thành viên từ API.
export type PaymentSummary = {
  loginCode: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  haveToPay: number;
  memberType?: string | null;
  memberTierName?: string | null;
  advancePaidAmount?: number;
  lastPaymentDate?: string | null;
  isAffiliate?: boolean;
  requiresRejoin?: boolean;
  isActive?: boolean;
  isDeleted?: boolean;
  unpaidYears?: number[];
  advancePaidYears?: number[];
};

// Dữ liệu các năm chưa đóng phí.
export type UnpaidFeeYear = {
  year: number;
  amountMoney: number;
  userUpdate: string;
  updatedDate: string;
  payments: unknown[] | null;
  isAdvance?: boolean;
  includesJoiningFee?: boolean;
  paidAmount?: number;
  remainingAmount?: number;
  dueDate?: string;
};

export type PaymentRequest = {
  year: number;
  loginCode: string;
  paymentAmount: number;
  paymentDate: string;
  paymentNote: string;
};

// Thông tin thành viên trả về từ API Search.
export type SearchMember = {
  loginCode: string;
  memberName: string;
  email: string;
  memberType: string;
  field: string;
  market: string;
  targetCustomers: string;
  size: string;
};

// Trạng thái đóng hội phí theo từng năm.
export type PaymentYearStatus = {
  year: number;
  amountOfMoney: number;
  isPaid: boolean;
  paidAmount?: number;
  remainingAmount?: number;
  isAdvance?: boolean;
  isFirstYear?: boolean;
  includesJoiningFee?: boolean;
};

// Chi tiết giao dịch nộp hội phí theo thành viên và năm từ API.
export type PaymentDetail = {
  year: number;
  loginCode: string;
  paymentAmount: number;
  paymentDate: string | null;
  paymentNote: string | null;
  billNumber?: string | null;
  receivedBy?: string | null;
  receivedByUserName?: string | null;
};
