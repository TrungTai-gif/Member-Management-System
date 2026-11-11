import { CommitteeMemberFormState } from "../../types/typesCommittee";
import { formatDateForInput } from "../formatCustomer";

export type CommitteeBackendDto = {
  loginCode?: string | null;
  cardCode?: string | null;
  fullName?: string | null;
  dateOfBirth?: string | null;
  gender?: boolean | number | string | null;
  phone?: string | null;
  email?: string | null;
  organisationName?: string | null;
  organisationRole?: string | null;
  leaderPosition?: string | null;
  position?: string | null;
  incumbency?: string | null;
  period?: string | null;
  operationStatus?: boolean | null;
  avatarUrl?: string | null;
};

// Chuyển dữ liệu form ban chấp hành sang payload gửi API.
export const mapFormToApiCommittee = (dataFe: CommitteeMemberFormState) => {
  const handleGender = (gender?: string | null): boolean | null => {
    if (gender === "male") return true;
    if (gender === "female") return false;
    return null;
  };
  const handleTime = (value?: string | null) => {
    if (!value || value.startsWith("0001-01-01")) return null;
    return new Date(value).toISOString();
  };
  const handleTerms = (terms?: string[] | null): string | null => {
    return terms && terms.length > 0 ? terms.join("; ") : null;
  };
  const handleOperationStatus = (status?: string | null): boolean | null => {
    if (status === "active") return true;
    if (status === "inactive") return false;
    return true;
  };
  return {
    loginCode: dataFe.loginCode?.trim() ?? "",
    fullName: dataFe.fullName?.trim() ?? "",
    email: dataFe.email?.trim() ?? "",
    phone: dataFe.phone?.trim() ?? "",
    cardCode: dataFe.cardCode?.trim() || null,
    dateOfBirth: handleTime(dataFe.dateOfBirth),
    gender: handleGender(dataFe.gender),
    leaderGender: handleGender(dataFe.gender),
    organisationName: dataFe.organisationName?.trim() || null,
    organisationRole: dataFe.organisationRole?.trim() || null,
    leaderPosition: dataFe.position?.trim() || null,
    incumbency: handleTerms(dataFe.terms),
    operationStatus: handleOperationStatus(dataFe.activityStatus),
    avatarUrl: dataFe.avatar?.startsWith("data:") ? dataFe.avatar : null,
  };
};

// Chuyển dữ liệu phản hồi API ban chấp hành sang dữ liệu form.
export const mapApiToFormCommittee = (
  dataBe: CommitteeBackendDto
): CommitteeMemberFormState => {
  const handleGender = (gender?: boolean | number | string | null): string => {
    if (gender === true || gender === 0 || gender === "male") return "male";
    if (gender === false || gender === 1 || gender === "female")
      return "female";
    return "";
  };
  const handleTime = (value?: string | null): string => {
    if (!value || value.startsWith("0001-01-01")) return "";
    return formatDateForInput(value);
  };
  const handleTerms = (terms?: string | null): string[] => {
    if (!terms || !terms.trim()) return [];
    return terms
      .split(/[;,]/)
      .map((term) => term.trim())
      .filter(Boolean);
  };
  return {
    loginCode: dataBe.loginCode ?? "",
    cardCode: dataBe.cardCode ?? "",
    fullName: dataBe.fullName ?? "",
    dateOfBirth: handleTime(dataBe.dateOfBirth),
    gender: handleGender(dataBe.gender),
    phone: dataBe.phone ?? "",
    email: dataBe.email ?? "",
    password: "",
    organisationName: dataBe.organisationName ?? "",
    organisationRole: dataBe.organisationRole ?? "",
    position: dataBe.leaderPosition ?? dataBe.position ?? "",
    terms: handleTerms(dataBe.incumbency ?? dataBe.period),
    attendanceRight: "no",
    activityStatus: dataBe.operationStatus === true ? "active" : "inactive",
    avatar: dataBe.avatarUrl ?? "",
  };
};

// Chuyển đổi trạng thái hoạt động sang mã số gửi API (1: hoạt động, 2: ngưng, 0: tất cả).
export const getStatusNumber = (status?: number | string): number => {
  if (typeof status === "number") return status;
  if (status === "active" || status === "1") return 1;
  if (status === "inactive" || status === "2") return 2;
  return 0;
};

export const appendFormData = (
  formData: FormData,
  data: Record<string, any>
) => {
  Object.entries(data).forEach(([key, value]) => {
    if (value === null || value === undefined || value === "") return;
    if (Array.isArray(value)) {
      formData.append(key, value.join("; "));
      return;
    }
    formData.append(key, String(value));
  });
};
