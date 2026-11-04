import { IndividualFormValues } from "../types/typesCustomer";
import { mapApiToForm, mapFormToApi } from "../utils/mapper/mapperIndividual";

//addIndividualCustomer
export const addIndividualCustomer = async (customer: IndividualFormValues) => {
  let data = mapFormToApi(customer);
  const res = await fetch("/api/Individual", {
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
  return mapApiToForm(data);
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
  return mapApiToForm(data);
};

//putIndividualCustomer
export const putIndividualCustomer = async (customer: IndividualFormValues) => {
  const data = mapFormToApi(customer);
  const res = await fetch(`/api/Individual/${customer.loginCode}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    throw new Error("Cập nhật thất bại");
  }
  return await res.json();
};

//getListIndividual
export const getListIndividual = async (
  pageNumber: number,
  pageSize: number
) => {
  const res = await fetch(`/api/Individual/${pageNumber}/${pageSize}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  if (!res.ok) {
    throw new Error("Lấy danh sách khách hàng cá nhân thất bại");
  }
  return await res.json();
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
    throw new Error("Xóa khách hàng cá nhân thất bại");
  }
  return await res.json();
};

//getAllIndividuals
export const getAllIndividuals = async () => {
  return await getListIndividual(1, 1000);
};
