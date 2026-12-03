import {
  IndividualFormState,
  Gender as FormGender,
} from "../../types/typesCustomer";
import {
  IndividualCustomer,
  IndividualFormValues,
  Gender as ApiGender,
} from "../../services/generated";
import { formatDateForInput } from "../formatCustomer";

export const mapFormToApiIndividual = (
  dataFe: IndividualFormState,
): IndividualFormValues => {
  // Chuyển dữ liệu form khách hàng cá nhân sang payload API IndividualFormValues
  const handleTime = (value?: string | null): string | undefined => {
    if (!value) return undefined;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  };

  const isBoard = dataFe.isBoard === "yes";

  return {
    loginCode: dataFe.loginCode?.trim() ?? "",
    fullName: dataFe.fullName?.trim() ?? "",
    phone: dataFe.phone?.trim() ?? "",
    email: dataFe.email?.trim() ?? "",
    position: dataFe.position ?? "",
    isBoard: isBoard ? "yes" : "no",
    gender: dataFe.gender || null,
    birthday: handleTime(dataFe.birthday),
    cardCode: dataFe.cardCode ?? "",
    unit: dataFe.unit || null,
    industry: dataFe.industry || null,
    field: dataFe.field || null,
    boardTitle: isBoard ? dataFe.boardTitle || null : null,
    boardTerm: isBoard ? dataFe.boardTerm || null : null,
    isActive: Boolean(dataFe.isActive),
  };
};

export const mapApiToFormIndividual = (
  dataBe: IndividualCustomer,
): IndividualFormState => {
  // Chuyển dữ liệu phản hồi API IndividualCustomer sang dữ liệu form
  const handleGender = (gender?: ApiGender | number | null): FormGender => {
    if (gender === ApiGender._1 || gender === 1) return "female";
    if (gender === ApiGender._0 || gender === 0) return "male";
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
    isBoard: dataBe.isBoard === true ? "yes" : "no",
    boardTitle: dataBe.boardTitle ?? "",
    boardTerm: dataBe.boardTerm ?? "",
    isActive: Boolean(dataBe.isActive),
  };
};
