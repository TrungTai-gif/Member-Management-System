import { CommitteeMemberFormState } from "../../types/typesCommittee";
import { ExecutiveCommitee } from "../../services/generated";
import { formatDateForInput } from "../formatCustomer";

export const mapFormToApiCommittee = (dataFe: CommitteeMemberFormState) => {
  // Chuyển dữ liệu form ban chấp hành sang payload API
  const handleGender = (gender?: string | null): boolean | undefined => {
    // Chuyển đổi giá trị giới tính form sang boolean API
    if (gender === "male") return true;
    if (gender === "female") return false;
    return undefined;
  };
  const handleTime = (value?: string | null): string | undefined => {
    // Định dạng chuỗi ngày tháng sang chuẩn ISO nếu hợp lệ
    if (!value || value.startsWith("0001-01-01")) return undefined;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  };
  const handleOperationStatus = (status?: string | null): boolean => {
    // Chuyển đổi trạng thái hoạt động từ chuỗi sang boolean
    return status !== "inactive";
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
    incumbency:
      dataFe.terms && dataFe.terms.length > 0 ? dataFe.terms.join("; ") : null,
    operationStatus: handleOperationStatus(dataFe.activityStatus),
    canCheckIn: Boolean(dataFe.canCheckIn),
    avatarUrl: dataFe.avatar?.startsWith("data:") ? dataFe.avatar : null,
    ...(dataFe.sourceMemberLoginCode?.trim()
      ? { sourceMemberLoginCode: dataFe.sourceMemberLoginCode.trim() }
      : {}),
  };
};

export const mapApiToFormCommittee = (
  dataBe: ExecutiveCommitee,
): CommitteeMemberFormState => {
  // Chuyển dữ liệu phản hồi API ExecutiveCommitee sang dữ liệu form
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
  const handleTerms = (
    terms?: Array<string> | string | null,
    period?: string | null,
  ): string[] => {
    if (Array.isArray(terms)) return terms.filter(Boolean);
    if (typeof terms === "string" && terms.trim()) {
      return terms
        .split(/[;,]/)
        .map((term) => term.trim())
        .filter(Boolean);
    }
    if (period) return [period];
    return [];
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
    terms: handleTerms(dataBe.incumbency, dataBe.period),
    activityStatus: dataBe.operationStatus === true ? "active" : "inactive",
    canCheckIn: Boolean(dataBe.canCheckIn),
    avatar: dataBe.avatarUrl ?? "",
  };
};

export const getStatusNumber = (status?: number | string): number => {
  // Chuyển đổi trạng thái hoạt động sang mã số gửi API (1: hoạt động, 2: ngưng, 0: tất cả)
  if (typeof status === "number") return status;
  if (status === "active" || status === "1") return 1;
  if (status === "inactive" || status === "2") return 2;
  return 0;
};
