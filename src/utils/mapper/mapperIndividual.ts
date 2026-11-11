import { IndividualFormValues, Gender } from "../../types/typesCustomer";
import { formatDateForInput } from "../formatCustomer";

export type IndividualBackendDto = {
  loginCode?: string | null;
  cardCode?: string | null;
  fullName?: string | null;
  position?: string | null;
  birthday?: string | null;
  gender?: number | string | null;
  phone?: string | null;
  email?: string | null;
  unit?: string | null;
  industry?: string | null;
  field?: string | null;
  isBoard?: boolean | string | null;
  boardTitle?: string | null;
  boardTerm?: string | null;
  isActive?: boolean | null;
};

// Chuyển dữ liệu form khách hàng cá nhân sang payload gửi API.
export const mapFormToApiIndividual = (dataFe: IndividualFormValues) => {
  const handleGender = (gender?: Gender | null): string | null => {
    if (gender === "male" || gender === "female") return gender;
    return null;
  };

  const handleTime = (value?: string | null) => {
    return value ? new Date(value).toISOString() : null;
  };
  const isBoard = dataFe.isBoard === "yes";
  return {
    loginCode: dataFe.loginCode?.trim() ?? "",
    fullName: dataFe.fullName?.trim() ?? "",
    phone: dataFe.phone?.trim() ?? "",
    email: dataFe.email?.trim() ?? "",
    position: dataFe.position ?? "",
    isBoard: isBoard ? "yes" : "no",
    gender: handleGender(dataFe.gender),
    birthday: handleTime(dataFe.birthday),
    cardCode: dataFe.cardCode ?? "",
    unit: dataFe.unit || null,
    industry: dataFe.industry || null,
    field: dataFe.field || null,
    boardTitle: isBoard ? (dataFe.boardTitle || null) : null,
    boardTerm: isBoard ? (dataFe.boardTerm || null) : null,
    isActive: Boolean(dataFe.isActive),
  };
};

// Chuyển dữ liệu phản hồi API cá nhân sang dữ liệu form.
export const mapApiToFormIndividual = (dataBe: IndividualBackendDto): IndividualFormValues => {
  const handleGender = (gender?: number | string | null): Gender => {
    if (gender === 0 || gender === "0" || gender === "male") return "male";
    if (gender === 1 || gender === "1" || gender === "female") return "female";
    return "";
  };

  const handleTime = (value?: string | null): string => {
    return value ? formatDateForInput(value) : "";
  };

  return {
    loginCode: dataBe.loginCode ?? "",
    cardCode: dataBe.cardCode ?? "",
    fullName: dataBe.fullName ?? "",
    position: dataBe.position ?? "",
    birthday: handleTime(dataBe.birthday),
    gender: handleGender(dataBe.gender),
    phone: dataBe.phone ?? "",
    email: dataBe.email ?? "",
    unit: dataBe.unit ?? "",
    industry: dataBe.industry ?? "",
    field: dataBe.field ?? "",
    isBoard: (dataBe.isBoard === true || dataBe.isBoard === "yes") ? "yes" : "no",
    boardTitle: dataBe.boardTitle ?? "",
    boardTerm: dataBe.boardTerm ?? "",
    isActive: Boolean(dataBe.isActive),
  };
};
