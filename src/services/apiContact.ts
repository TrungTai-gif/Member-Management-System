import { handleApiError, showApiErrorToast, withSignal } from "./apiHelper";
import { OpenAPI } from "./generated";
import { request as __request } from "./generated/core/request";
import { toast } from "../utils/toast";

export type SystemContactInfo = {
  hotline: string;
  website: string;
  fanpage: string;
  email: string;
  address: string;
  coordinates: string;
};

const normalizeSystemContact = (data: any): SystemContactInfo => {
  if (data != null && (typeof data !== "object" || Array.isArray(data))) {
    throw new Error("Thông tin liên hệ trả về không hợp lệ.");
  }
  return {
    hotline: String(data?.hotline ?? ""),
    website: String(data?.website ?? ""),
    fanpage: String(data?.fanpage ?? ""),
    email: String(data?.email ?? ""),
    address: String(data?.address ?? ""),
    coordinates: String(data?.coordinates ?? ""),
  };
};

/** Lấy thông tin liên hệ hệ thống từ API (dùng MSW khi BE chưa mở endpoint). */
export const getContactInfo = async (
  signal?: AbortSignal,
): Promise<SystemContactInfo> => {
  try {
    const promise = __request<any>(OpenAPI, {
      method: "GET",
      url: "/api/Contact",
    });
    const data = await withSignal(promise, signal);
    return normalizeSystemContact(data);
  } catch (error) {
    return handleApiError(error, "Lấy thông tin liên hệ thất bại.");
  }
};

/** Cập nhật thông tin liên hệ hệ thống qua API (dùng MSW khi BE chưa mở endpoint). */
export const updateContactInfo = async (
  contact: SystemContactInfo,
): Promise<SystemContactInfo> => {
  try {
    const data = await __request<any>(OpenAPI, {
      method: "PUT",
      url: "/api/Contact",
      body: contact,
      mediaType: "application/json",
    });
    const updated = normalizeSystemContact(data ?? contact);
    toast.success("Cập nhật thông tin liên hệ thành công!");
    return updated;
  } catch (error) {
    showApiErrorToast(
      toast.error,
      error,
      "Cập nhật thông tin liên hệ thất bại.",
    );
    return handleApiError(error, "Cập nhật thông tin liên hệ thất bại.");
  }
};

