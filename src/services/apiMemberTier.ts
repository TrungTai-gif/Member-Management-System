import { handleApiError, isAbortError, withSignal } from "./apiHelper";
import { ApiError, MemberTierService, type MemberTier } from "./generated";

export type { MemberTier };

/** Lấy danh sách hạng thành viên từ API. */
export const getMemberTiers = async (
  onlyActive = true,
  signal?: AbortSignal,
): Promise<MemberTier[]> => {
  try {
    const data = await withSignal(
      MemberTierService.getApiMemberTier(onlyActive),
      signal,
    );
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return handleApiError(error, "Không thể tải danh sách hạng thành viên.");
  }
};

/** Lấy chi tiết một hạng thành viên theo ID; trả về null nếu không tồn tại (404). */
export const getMemberTierById = async (
  id: number,
  signal?: AbortSignal,
): Promise<MemberTier | null> => {
  try {
    const data = await withSignal(
      MemberTierService.getApiMemberTier1(id),
      signal,
    );
    return data && typeof data === "object" ? data : null;
  } catch (error) {
    if (!isAbortError(error) && error instanceof ApiError && error.status === 404) {
      return null;
    }
    return handleApiError(error, "Không thể tải thông tin hạng thành viên.");
  }
};

export const createMemberTier = async (
  payload: MemberTier,
): Promise<MemberTier> => {
  try {
    return await MemberTierService.postApiMemberTier(payload);
  } catch (error) {
    return handleApiError(error, "Không thể tạo hạng thành viên.");
  }
};

export const updateMemberTier = async (
  id: number,
  payload: MemberTier,
): Promise<MemberTier> => {
  try {
    return await MemberTierService.putApiMemberTier(id, payload);
  } catch (error) {
    return handleApiError(error, "Không thể cập nhật hạng thành viên.");
  }
};

