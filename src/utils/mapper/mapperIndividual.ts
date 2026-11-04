import { IndividualFormValues, Gender } from "../../types/typesCustomer";
import { formatDateForInput } from "../formatCustomer";

export const mapFormToApi = (dataFe: IndividualFormValues) => {
  const handleGender = (gender: Gender): number | null => {
    if (!gender) return null;
    if (gender === "male") return 0;
    if (gender === "female") return 1;
    return null;
  };
  const hanldeTime = (value?: string | null) => {
    return value ? new Date(value).toISOString() : null;
  };

  return {
    ...dataFe,
    birthday: hanldeTime(dataFe.birthday),
    gender: handleGender(dataFe.gender),
    isBoard: dataFe.isBoard === "yes",
    isActive: Boolean(dataFe.isActive),
  };
};

export const mapApiToForm = (dataBe: any): IndividualFormValues => {
  const handleGender = (gender: any): Gender => {
    if (gender === 0) return "male";
    if (gender === 1) return "female";
    return "";
  };
  const hanldeTime = (value: string | null): string => {
    return value !== null && value !== undefined ? formatDateForInput(value) : "";
  };

  return {
    ...dataBe,
    loginCode: dataBe.loginCode ?? "",
    cardCode: dataBe.cardCode ?? "",
    fullName: dataBe.fullName ?? "",
    position: dataBe.position ?? "",
    birthday: hanldeTime(dataBe.birthday),
    gender: handleGender(dataBe.gender),
    phone: dataBe.phone ?? "",
    email: dataBe.email ?? "",
    password: dataBe.password ?? "",
    unit: dataBe.unit ?? "",
    industry: dataBe.industry ?? "",
    field: dataBe.field ?? "",
    isBoard: dataBe.isBoard ? "yes" : "no",
    boardTitle: dataBe.boardTitle ?? "",
    boardTerm: dataBe.boardTerm ?? "",
    isActive: Boolean(dataBe.isActive),
  };
};
