import type {
  Contact,
  FormMode,
  Errors,
} from "./typesCustomer";
import type { Club as ApiClub } from "../services/generated";
import type { SearchMemberDto } from "../services/apiMeeting";

export type ClubMode = FormMode;
export type MemberKind = "enterprise" | "individual" | "partner";
export type ClubMemberDto = Omit<SearchMemberDto, "market"> & { market: string | null };
export type ClubMember = string | ClubMemberDto;

export interface ClubValues {
  code: string;
  nameVi: string;
  nameEn: string;
  shortName: string;
  address: string;
  taxCode: string;
  phone: string;
  email: string;
  website: string;
  fanpage: string;
  foundedDate: string;
  decision: string;
  industry: string;
  field: string;
  market: string;
  contacts: Contact[];
  isActive: boolean;
}

export interface ClubRecord extends ClubValues {
  id: string;
  members?: ClubMember[];
}

export type ClubDto = Omit<ApiClub, "members"> & { members?: ClubMember[] | null };

// Swagger nhận các loginCode khi ghi Club; response có thể chứa đầy đủ hồ sơ thành viên.
export type ClubPayload = Omit<ApiClub, "memberCount">;

export type ClubCsvRow = {
  line: number;
  values: ClubValues;
  errors: Errors;
  saved?: boolean;
  requestError?: string;
};

