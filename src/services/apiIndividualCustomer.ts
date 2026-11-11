import { toWildcard, WILDCARD } from "../types/api";
import { IndividualFormValues } from "../types/typesCustomer";
import {
  mapApiToFormIndividual,
  mapFormToApiIndividual,
} from "../utils/mapper/mapperIndividual";
import { toast } from "../utils/toast";

//addIndividualCustomer
export const addIndividualCustomer = async (customer: IndividualFormValues) => {
  let data = mapFormToApiIndividual(customer);
  const res = await fetch("/api/Individual", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  const result = await res.text();
  if (!res.ok || result !== "Added") {
    const errorText = await res.json().catch(() => res.statusText);
    console.log(errorText);
    throw new Error(
      typeof errorText === "string" ? errorText : JSON.stringify(errorText)
    );
  }
  // data = await res.json();
  // return mapApiToFormIndividual(data);
  toast.success(`Đã thêm khách hàng ${data.loginCode} ${data.fullName}`);
  return result;
};

//getIndividualCustomer
export const getIndividualCustomer = async (loginCode: string) => {
  const res = await fetch(`/api/Individual/bylogincode/${loginCode}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    throw new Error("Lấy thông tin khách hàng thất bại");
  }
  const data = await res.json();
  return mapApiToFormIndividual(data);
};

//putIndividualCustomer
export const putIndividualCustomer = async (customer: IndividualFormValues) => {
  const data = mapFormToApiIndividual(customer);
  const res = await fetch(`/api/Individual/${customer.loginCode}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  const result = await res.json();
  if (!res.ok || result.msg !== "Updated") {
    throw new Error("Cập nhật thất bại");
  }
  toast.success(`${data.loginCode} ${data.fullName}`, "Đã cập nhập");
  return result;
};

//getListIndividual
export interface getListIndividualProps {
  pageNumber?: number;
  pageSize?: number;
  industry?: string;
  field?: string;
  boardTitle?: string;
  searchText?: string;
  signal?: AbortSignal;
}
export const getListIndividual = async ({
  pageNumber = 1,
  pageSize = 6,
  industry,
  field,
  boardTitle,
  searchText,
  signal,
}: getListIndividualProps = {}) => {
  const [i, f, b] = [industry, field, boardTitle].map(toWildcard);
  const s = searchText?.trim() || WILDCARD;
  const res = await fetch(
    `/api/Individual/${pageNumber}/${pageSize}` +
      `?industry=${i}&field=${f}&boardTitle=${b}&searchText=${s}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error("Lấy danh sách khách hàng cá nhân thất bại");
  }
  const data = await res.json();
  return data.map(mapApiToFormIndividual);
};

//getCountIndividual
export interface getCountIndividualProps {
  industry?: string;
  field?: string;
  boardTitle?: string;
  searchText?: string;
  signal?: AbortSignal;
}
export const getCountIndividual = async ({
  industry,
  field,
  boardTitle,
  searchText,
  signal,
}: getCountIndividualProps = {}) => {
  const [i, f, b] = [industry, field, boardTitle].map(toWildcard);
  const s = searchText?.trim() || WILDCARD;
  const res = await fetch(
    `/api/Individual/count?industry=${i}&field=${f}&boardTitle=${b}&searchText=${s}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error("Lấy số lượng khách hàng cá nhân thất bại");
  }
  const data = await res.json();
  return data.count;
};

//deleteIndividualCustomer
export const deleteIndividualCustomer = async (loginCode: string) => {
  const res = await fetch(`/api/Individual/${loginCode}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    toast.error("Xóa khách hàng cá nhân thất bại");
    throw new Error("Xóa khách hàng cá nhân thất bại");
  }
  return await res.json();
};
