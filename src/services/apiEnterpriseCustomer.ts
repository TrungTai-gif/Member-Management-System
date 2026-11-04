import { EnterpriseFormValues } from "../types/typesCustomer";
import { mapApiToForm, mapFormToApi } from "../utils/mapper/mapperEnterprise";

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
  if (!res.ok) {
    throw new Error("Cập nhật thất bại");
  }
  // console.log(await res.json());
  return await res.json();
};

export const getListEnterprise = async (
  pageNumber: number,
  pageSize: number
) => {
  const res = await fetch(`/api/EnterpriseCustomer/${pageNumber}/${pageSize}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    throw new Error("Lấy danh sách khách hàng doanh nghiệp thất bại");
  }
  return await res.json();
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
    throw new Error("Xóa khách hàng doanh nghiệp thất bại");
  }
  return await res.json();
};

//getAllEnterprises
export const getAllEnterprises = async () => {
  return await getListEnterprise(1, 1000);
};
