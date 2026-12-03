import type { ClubDto, ClubPayload } from "../types/typesClub";
import { handleApiError, withSignal } from "./apiHelper";
import { invalidateCategoryCache } from "./categoryCache";
import { ClubService, OpenAPI } from "./generated";
import { request } from "./generated/core/request";

// Lấy toàn bộ câu lạc bộ; backend hiện chưa cung cấp tham số phân trang.
export const getClubs = async (signal?: AbortSignal): Promise<ClubDto[]> => {
  try {
    const data = await withSignal(ClubService.getApiClub(), signal);
    if (!Array.isArray(data)) throw new Error("Phản hồi danh sách câu lạc bộ không hợp lệ.");
    return data;
  } catch (error) {
    return handleApiError(error, "Lấy danh sách câu lạc bộ thất bại.");
  }
};

// Gửi dữ liệu Club; kết quả lưu được kiểm tra lại bằng GET tại form.
export const createClub = async (club: ClubPayload): Promise<void> => {
  try {
    await ClubService.postApiClub(club);
    invalidateCategoryCache(["clubs"]);
  } catch (error) {
    return handleApiError(error, "Thêm câu lạc bộ thất bại.");
  }
};

// Đọc thông tin Club và các mã thành viên theo code.
export const getClubByCode = async (
  code: string,
  signal?: AbortSignal,
): Promise<ClubDto> => {
  try {
    const data = await withSignal(
      request<ClubDto>(OpenAPI, {
        method: "GET",
        url: "/api/Club/bycode/{code}",
        path: { code },
      }),
      signal,
    );
    if (!data || Array.isArray(data) || typeof data.code !== "string") {
      throw new Error("Phản hồi thông tin câu lạc bộ không hợp lệ.");
    }
    return data;
  } catch (error) {
    return handleApiError(error, "Không thể tải thông tin câu lạc bộ.");
  }
};

// Cập nhật thông tin Club; thêm liên kết thành viên dùng addClubMember.
export const updateClub = async (
  code: string,
  club: ClubPayload,
): Promise<void> => {
  try {
    await request(OpenAPI, {
      method: "PUT",
      url: "/api/Club/{code}",
      path: { code },
      body: club,
      mediaType: "application/json",
    });
    invalidateCategoryCache(["clubs"]);
  } catch (error) {
    return handleApiError(error, "Không thể cập nhật câu lạc bộ.");
  }
};

// Xóa câu lạc bộ theo code; response không có body vẫn là HTTP thành công.
export const deleteClub = async (code: string): Promise<boolean> => {
  try {
    const result = await request<boolean | void>(OpenAPI, {
      method: "DELETE",
      url: "/api/Club/{code}",
      path: { code },
    });
    invalidateCategoryCache(["clubs"]);
    return result !== false;
  } catch (error) {
    return handleApiError(error, "Xóa câu lạc bộ thất bại.");
  }
};

// Backend dùng GET này để thêm liên kết; chỉ gọi từ thao tác xác nhận thêm.
export const addClubMember = async (code: string, loginCode: string): Promise<void> => {
  try {
    await request(OpenAPI, {
      method: "GET",
      url: "/api/Club/member/{code}/{loginCode}",
      path: { code, loginCode },
      headers: { "Cache-Control": "no-cache" },
    });
  } catch (error) {
    return handleApiError(error, "Không thể thêm thành viên vào câu lạc bộ.");
  }
};

// Chỉ gỡ liên kết với Club, không xóa hồ sơ thành viên trong hệ thống.
export const deleteClubMember = async (
  code: string,
  loginCode: string,
): Promise<boolean> => {
  try {
    const deleted = await request<boolean | void>(OpenAPI, {
      method: "DELETE",
      url: "/api/Club/member/{code}/{loginCode}",
      path: { code, loginCode },
    });
    return deleted !== false;
  } catch (error) {
    return handleApiError(error, "Không thể xóa thành viên khỏi câu lạc bộ.");
  }
};
