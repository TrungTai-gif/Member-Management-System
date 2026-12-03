import type { Sponsor as ApiSponsor } from "../services/generated";

export type SponsorHistoryType =
  "committee" | "partner" | "enterprise" | "individual";

export type SponsorHistoryRecord = {
  id: string;
  entityId: string;
  entityType: SponsorHistoryType;
  date: string;
  content: string;
  product: string;
  unit: string;
  quantity: number;
  amount: number;
  recipient: string;
  fileNames?: string[];
  attachment?: string;
  attachmentUrl?: string;
  unitPrice?: number;
  programCode?: string;
  attachments?: File[];
};

// Dữ liệu gửi đến API tài trợ từ Swagger OpenAPI
export type SponsorPayload = ApiSponsor;

export interface GetSponsorsParams {
  memberCode: string;
  from: string;
  to: string;
  searchText: string;
  pageNumber?: number;
  pageSize?: number;
  signal?: AbortSignal;
}

export interface SponsorYearParams {
  memberCode: string;
  year: number;
  signal?: AbortSignal;
}

export interface SponsorHistoryParams extends SponsorYearParams {
  quarter: number;
}

export type SponsorRecord = Omit<SponsorPayload, "id" | "member"> & {
  id: number;
  fileNames?: string[] | null;
};

export type SponsorResult = SponsorRecord | { msg: string };

export type SponsorCustomer = {
  code: string;
  name: string;
  email: string;
};

export type SponsorSearchRecord = {
  loginCode: string;
  memberName: string;
  email: string;
};

export type SponsorProfileResponse = {
  memberCode: string | null;
};

// Dữ liệu dùng để hiển thị danh sách và chi tiết tài trợ.
export type SponsorDisplayRecord = SponsorRecord & {
  customerName?: string;
  email?: string;
  product?: string;
  unit?: string;
  date?: string;
};

export type SponsorFormValues = {
  loginCode: string;
  quantity: string;
  unitPrice: string;
  sponsorContent: string;
  sponsorDate: string;
  product: string;
  unit: string;
  attachments: File[];
};
