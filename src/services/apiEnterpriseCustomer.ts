import { toWildcard, WILDCARD } from "../types/api";
import { EnterpriseFormValues } from "../types/typesCustomer";
import { mapApiToForm, mapFormToApi } from "../utils/mapper/mapperEnterprise";
import { toast } from "../utils/toast";

//addEnterpriseCustomer
export const addEnterpriseCustomer = async (customer: EnterpriseFormValues) => {
  // console.log("1", customer);
  let data = mapFormToApi(customer);
  // console.log("2", data);
  const res = await fetch("/api/EnterpriseCustomer", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorText = await res.json().catch(() => res.statusText);
    console.log(errorText);
    throw new Error(
      typeof errorText === "string" ? errorText : JSON.stringify(errorText)
    );
  }
  data = await res.json();
  if (data.loginCode)
    toast.success(
      `Đã thêm khách hàng doanh nghiệp ${data.loginCode} ${data.nameVi}`
    );
  // console.log("3", mapApiToForm(data));
  return mapApiToForm(data);
};

//getEnterpriseCustomer
export const getEnterpriseCustomer = async (loginCode: string) => {
  const res = await fetch(`/api/EnterpriseCustomer/bylogincode/${loginCode}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    throw new Error("Lấy thông tin khách hàng thất bại");
  }
  // console.log(await res.json());
  const data = await res.json();
  // console.log(data);
  // console.log(mapApiToForm(data));
  return mapApiToForm(data);
};

//putEnterpriseCustomer
export const putEnterpriseCustomer = async (customer: EnterpriseFormValues) => {
  const data = mapFormToApi(customer);
  const res = await fetch(`/api/EnterpriseCustomer/${customer.loginCode}`, {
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
  toast.success(`${data.loginCode} - ${data.nameVi}`, "Đã cập nhập");
  // console.log(await res.json());
  return result;
};

//getListEnterprise   -   fixed
export interface getListEnterpriseProps {
  pageNumber?: number;
  pageSize?: number;
  field?: string;
  market?: string;
  targetCustomer?: string;
  address?: string;
  searchText?: string;
  signal?: AbortSignal;
}
export const getListEnterprise = async ({
  pageNumber = 1,
  pageSize = 6,
  field,
  market,
  targetCustomer,
  address,
  searchText,
  signal,
}: getListEnterpriseProps = {}) => {
  const [f, m, t, a] = [field, market, targetCustomer, address].map(toWildcard);
  const s = searchText?.trim() || WILDCARD;
  const res = await fetch(
    `/api/EnterpriseCustomer/${pageNumber}/${pageSize}/${f}/${m}` +
      `?targetCustomer=${t}&address=${a}&searchText=${s}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error("Lấy danh sách khách hàng doanh nghiệp thất bại");
  }
  const data = await res.json();
  return data.map(mapApiToForm);
};

//getCountEnterprise
export interface getCountEnterprisePros {
  field?: string;
  market?: string;
  targetCustomer?: string;
  address?: string;
  searchText?: string;
  signal?: AbortSignal;
}
export const getCountEnterprise = async ({
  field,
  market,
  targetCustomer,
  address,
  searchText,
  signal,
}: getCountEnterprisePros = {}) => {
  const [f, m, t, a] = [field, market, targetCustomer, address].map(toWildcard);
  const s = searchText?.trim() || WILDCARD;
  const res = await fetch(
    `/api/EnterpriseCustomer/count/${f}/${m}` +
      `?targetCustomer=${t}&address=${a}&searchText=${s}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
      signal,
    }
  );
  if (!res.ok) {
    throw new Error("Phân trang thất bại");
  }
  const data = await res.json();
  return data.count;
};

//deleteEnterpriseCustomer
export const deleteEnterpriseCustomer = async (loginCode: string) => {
  const res = await fetch(`/api/EnterpriseCustomer/${loginCode}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    toast.error("Xóa khách hàng doanh nghiệp thất bại");
    throw new Error("Xóa khách hàng doanh nghiệp thất bại");
  }
  return await res.json();
};
