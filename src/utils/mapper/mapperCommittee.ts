import {
  CommitteeApi,
  CommitteeMemberFormState,
} from "../../types/typesComittee";
import { formatDateForInput } from "../formatCustomer";

export const mapFormToCommitteeApi = (committee: CommitteeMemberFormState) => {
  const handleGender = (gender: string): boolean => {
    if (gender === "male") return true;
    if (gender === "female") return false;
    return false;
  };
  const hanldeTerms = (terms: string[]): string => {
    return terms.join(", ");
  };
  return {
    ...committee,
    cardCode: committee.cardCode || null,
    dateOfBirth: committee.dateOfBirth
      ? new Date(committee.dateOfBirth).toISOString()
      : "1990-01-01T00:00:00Z",
    gender: handleGender(committee.gender),
    organisationName: committee.organisationName || null,
    organisationRole: committee.organisationRole || null,
    position: committee.position || null,
    period: hanldeTerms(committee.terms),
    operationStatus: committee.activityStatus === "inactive" ? false : true,
    memberType: 1,
  };
};

export const mapApiToCommitteeForm = (
  committee: CommitteeApi
): CommitteeMemberFormState => {
  const hanldeGender = (gender: boolean): string => {
    return gender ? "male" : "female";
  };
  const hanldeTerms = (terms: string | null): string[] => {
    return terms ? terms.split(",").map((term) => term.trim()) : [];
  };
  return {
    loginCode: committee.loginCode,
    cardCode: committee.cardCode || "",
    fullName: committee.fullName,
    dateOfBirth: formatDateForInput(committee.dateOfBirth),
    gender: hanldeGender(committee.gender),
    phone: committee.phone,
    email: committee.email,
    password: committee.password,
    organisationName: committee.organisationName || "",
    organisationRole: committee.organisationRole || "",
    position: committee.position || "",
    terms: hanldeTerms(committee.period),
    attendanceRight: "no",
    activityStatus: committee.operationStatus ? "active" : "inactive",
    avatar: committee.avatarUrl || "",
  };
};

export const appendFormData = (
  formData: FormData,
  data: Record<string, any>
) => {
  Object.entries(data).forEach(([key, value]) => {
    if (value === null || value === undefined) return;
    if (Array.isArray(value)) {
      formData.append(key, value.join(", "));
      return;
    }
    formData.append(key, String(value));
  });
};
