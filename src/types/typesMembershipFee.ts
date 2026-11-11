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
