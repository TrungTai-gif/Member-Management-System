import type { Level, LevelValues } from "../types/typesLevel";
import { handleApiError, withSignal } from "./apiHelper";
import { OpenAPI } from "./generated";
import { request } from "./generated/core/request";

// Lấy danh sách hạng thành viên từ API
export const getMembershipLevels = async (
  signal?: AbortSignal,
): Promise<Level[]> => {
  try {
    const data = await withSignal(request<Level[]>(OpenAPI, {
      method: "GET", url: "/api/MembershipLevel",
    }), signal);
    if (!Array.isArray(data)) throw new Error("Danh sách hạng thành viên không hợp lệ.");
    return data;
  } catch (error) {
    return handleApiError(error, "Lấy danh sách hạng thành viên thất bại");
  }
};

// Lấy chi tiết hạng thành viên theo mã từ API
export const getMembershipLevelById = async (
  id: string,
  signal?: AbortSignal,
): Promise<Level> => {
  try {
    const data = await withSignal(request<Level>(OpenAPI, {
      method: "GET", url: "/api/MembershipLevel/{id}", path: { id },
    }), signal);
    if (!data || typeof data.id !== "string") throw new Error("Thông tin hạng thành viên không hợp lệ.");
    return data;
  } catch (error) {
    return handleApiError(error, "Lấy chi tiết hạng thành viên thất bại");
  }
};

// Cập nhật hạng thành viên theo mã qua API
export const updateMembershipLevel = async (
  id: string,
  values: LevelValues,
): Promise<Level> => {
  try {
    const data = await request<Level>(OpenAPI, {
      method: "PUT", url: "/api/MembershipLevel/{id}", path: { id },
      body: values, mediaType: "application/json",
    });
    if (!data || typeof data.id !== "string") throw new Error("Kết quả cập nhật hạng thành viên không hợp lệ.");
    return data;
  } catch (error) {
    return handleApiError(error, "Cập nhật hạng thành viên thất bại");
  }
};
