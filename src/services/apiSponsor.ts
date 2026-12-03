import type {
  GetSponsorsParams,
  SponsorHistoryParams,
  SponsorPayload,
  SponsorRecord,
  SponsorResult,
  SponsorYearParams,
} from "../types/typesDonation";
import { handleApiError, notifyUnauthorized, withSignal } from "./apiHelper";
import { OpenAPI, SponsorService } from "./generated";
import { getHeaders, request } from "./generated/core/request";

export const addSponsor = async (
  sponsor: FormData,
  signal?: AbortSignal,
): Promise<SponsorResult> => {
  // Giữ nguyên FormData để trình duyệt đặt multipart boundary và dùng cấu hình API chung.
  try {
    return await withSignal(request<SponsorResult>(OpenAPI, {
      method: "POST",
      url: "/api/Sponsor",
      body: sponsor,
    }), signal);
  } catch (error) {
    return handleApiError(error, "Thêm tài trợ thất bại.");
  }
};

export const getSponsorHistory = async ({
  memberCode,
  quarter,
  year,
  signal,
}: SponsorHistoryParams): Promise<SponsorRecord[]> => {
  // Lấy lịch sử tài trợ theo quý và năm qua SponsorService
  try {
    const promise = SponsorService.getApiSponsor(
      memberCode.trim(),
      quarter,
      year,
    );
    const data = await withSignal(promise, signal);
    if (!Array.isArray(data)) throw new Error("Phản hồi lịch sử tài trợ không hợp lệ.");
    return data;
  } catch (error) {
    return handleApiError(error, "Lấy lịch sử tài trợ thất bại.");
  }
};

export const getSponsorHistoryByYear = async ({
  memberCode,
  year,
  signal,
}: SponsorYearParams): Promise<SponsorRecord[]> => {
  // Lấy lịch sử tài trợ cả năm qua SponsorService
  try {
    const promise = SponsorService.getApiSponsor1(memberCode.trim(), year);
    const data = await withSignal(promise, signal);
    if (!Array.isArray(data)) throw new Error("Phản hồi lịch sử tài trợ không hợp lệ.");
    return data;
  } catch (error) {
    return handleApiError(error, "Lấy lịch sử tài trợ theo năm thất bại.");
  }
};

export const updateSponsor = async (
  sponsor: SponsorPayload & { id: number },
  signal?: AbortSignal,
): Promise<SponsorResult> => {
  // Cập nhật thông tin tài trợ qua SponsorService
  try {
    const promise = SponsorService.putApiSponsor(sponsor.id, sponsor);
    return await withSignal(promise, signal);
  } catch (error) {
    return handleApiError(error, "Cập nhật tài trợ thất bại.");
  }
};

export const getListSponsor = async ({
  memberCode,
  from,
  to,
  searchText,
  pageNumber = 1,
  pageSize = 6,
  signal,
}: GetSponsorsParams): Promise<SponsorRecord[]> => {
  // Lấy danh sách tài trợ phân trang qua SponsorService
  try {
    const promise = SponsorService.getApiSponsorAdmin(
      from,
      to,
      memberCode.trim(),
      pageNumber,
      pageSize,
      searchText.trim() || "__@_@__",
    );
    const data = await withSignal(promise, signal);
    if (!Array.isArray(data)) throw new Error("Phản hồi danh sách tài trợ không hợp lệ.");
    return data;
  } catch (error) {
    return handleApiError(error, "Lấy danh sách tài trợ thất bại.");
  }
};

export const getCountSponsor = async ({
  memberCode,
  from,
  to,
  searchText,
  signal,
}: Omit<GetSponsorsParams, "pageNumber" | "pageSize">): Promise<{
  count: number;
  sum?: number;
}> => {
  // Lấy số bản ghi và tổng tiền theo cùng bộ lọc, không phụ thuộc phân trang.
  try {
    const promise = SponsorService.getApiSponsorAdminCount(
      from,
      to,
      memberCode.trim(),
      searchText.trim() || "__@_@__",
    );
    const result = await withSignal(promise, signal);
    const count = typeof result === "number" ? result : result?.count;
    if (typeof count !== "number") throw new Error("Phản hồi số lượng tài trợ không hợp lệ.");
    return { count, sum: typeof result?.sum === "number" ? result.sum : undefined };
  } catch (error) {
    return handleApiError(error, "Lấy số lượng tài trợ thất bại.");
  }
};

export const deleteSponsor = async (
  id: number,
  signal?: AbortSignal,
): Promise<boolean> => {
  // Xóa bản ghi tài trợ theo ID qua SponsorService
  try {
    const promise = SponsorService.deleteApiSponsor(id);
    const result = await withSignal(promise, signal);
    return result !== false;
  } catch (error) {
    return handleApiError(error, "Xóa tài trợ thất bại.");
  }
};

export const downloadSponsor = async (
  id: number,
  fileName: string,
  signal?: AbortSignal,
): Promise<Blob> => {
  // Tải tệp đính kèm tài trợ theo ID và tên tệp
  const url = `/api/Sponsor/download/${id}/${encodeURIComponent(fileName)}`;
  const headers = await getHeaders(OpenAPI, { method: "GET", url });
  const response = await fetch(`${OpenAPI.BASE}${url}`, {
    method: "GET", headers, signal,
    ...(OpenAPI.WITH_CREDENTIALS ? { credentials: OpenAPI.CREDENTIALS } : {}),
  });
  if (!response.ok) {
    if (response.status === 401) {
      notifyUnauthorized();
    }
    throw new Error(`Tải tệp tài trợ thất bại (HTTP ${response.status}).`);
  }
  return response.blob();
};
