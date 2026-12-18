import { WILDCARD } from "../types/api";
import { CommitteeMemberFormState } from "../types/typesCommittee";
import {
  getStatusNumber,
  mapApiToFormCommittee,
  mapFormToApiCommittee,
} from "../utils/mapper/mapperCommittee";
import { toast } from "../utils/toast";
import { ApiStatusError, handleApiError, showApiErrorToast, withSignal } from "./apiHelper";
import {
  MemberService,
  type ExecutiveCsvImportResult,
  type ExecutiveSourceLookupItem,
} from "./generated";

export const getCommittee = async (
  loginCode: string,
  signal?: AbortSignal,
) => {
  // Lấy chi tiết thông tin ban chấp hành theo mã qua service tự sinh
  try {
    const data = await withSignal(
      MemberService.getApiMemberMember(loginCode),
      signal,
    );
    if (!data) throw new ApiStatusError("Không tìm thấy ban chấp hành.", 404);
    return mapApiToFormCommittee(data);
  } catch (error) {
    return handleApiError(error, "Lấy thông tin BCH thất bại");
  }
};

export const addCommittee = async (
  committe: CommitteeMemberFormState,
  avatarFile: File | null
) => {
  // Thêm mới ban chấp hành kèm tệp ảnh đại diện qua service tự sinh
  const payload = {
    ...mapFormToApiCommittee(committe),
    avatarImage: avatarFile ?? undefined,
  };
  try {
    const result = await MemberService.postApiMember(payload as any);
    if ((result as unknown) === false) throw new Error("Thêm ban chấp hành thất bại");
    if (typeof result === "string" && result.toLowerCase() !== "added") {
      throw new Error(result);
    }
    toast.success(
      `Đã thêm ban chấp hành ${committe.loginCode} - ${committe.fullName}`
    );
    return result ?? "added";
  } catch (error) {
    showApiErrorToast(
      toast.error,
      error,
      `Thêm ban chấp hành ${committe.loginCode} - ${committe.fullName} thất bại`,
    );
    return handleApiError(error, "Thêm khách hàng thất bại");
  }
};

export const updateCommittee = async (
  committee: CommitteeMemberFormState,
  avatarFile: File | null
) => {
  // Cập nhật thông tin ban chấp hành qua service tự sinh
  const payload = {
    ...mapFormToApiCommittee(committee),
    avatarImage: avatarFile ?? undefined,
  };
  try {
    const data = await MemberService.putApiMember(
      committee.loginCode,
      payload as any
    );
    if (data === false) throw new Error("Cập nhật ban chấp hành thất bại");
    toast.success(
      `${committee.loginCode} - ${committee.fullName}`,
      "Đã cập nhật"
    );
    return data ? mapApiToFormCommittee(data) : committee;
  } catch (error) {
    showApiErrorToast(
      toast.error,
      error,
      `Cập nhật ban chấp hành ${committee.loginCode} - ${committee.fullName} thất bại`,
    );
    return handleApiError(error, "Cập nhập khách hàng thất bại");
  }
};

export interface getListCommitteeProps {
  status?: number | string;
  searchText?: string;
  pageNumber?: number;
  pageSize?: number;
  signal?: AbortSignal;
}

export const getListCommittee = async ({
  status = 0,
  searchText,
  pageNumber = 1,
  pageSize = 6,
  signal,
}: getListCommitteeProps = {}): Promise<CommitteeMemberFormState[]> => {
  // Lấy danh sách ban chấp hành có phân trang và tìm kiếm qua service tự sinh
  const memberType = 0;
  const statusParam = getStatusNumber(status);
  try {
    const promise = MemberService.getApiMemberMembers(
      memberType,
      statusParam,
      searchText?.trim() || WILDCARD,
      pageNumber,
      pageSize
    );
    const data = await withSignal(promise, signal);
    return Array.isArray(data) ? data.map(mapApiToFormCommittee) : [];
  } catch (error) {
    return handleApiError(error, "Lấy danh sách ban chấp hành thất bại");
  }
};

export interface getCountCommitteeProps {
  status?: number | string;
  searchText?: string;
  signal?: AbortSignal;
}

export const getCountCommittee = async ({
  status = 0,
  searchText,
  signal,
}: getCountCommitteeProps = {}): Promise<number> => {
  // Lấy tổng số lượng ban chấp hành theo tiêu chí tìm kiếm qua service tự sinh
  const memberType = 0;
  const statusParam = getStatusNumber(status);
  try {
    const promise = MemberService.getApiMemberCountBch(
      memberType,
      statusParam,
      searchText?.trim() || WILDCARD
    );
    const data = await withSignal(promise, signal);
    const count = typeof data === "number" ? data : data?.count ?? data?.total;
    if (typeof count !== "number") throw new Error("Số lượng ban chấp hành không hợp lệ.");
    return count;
  } catch (error) {
    return handleApiError(error, "Lấy số lượng ban chấp hành thất bại");
  }
};

export const lookupCommitteeSource = async (
  keyword: string,
  signal?: AbortSignal,
): Promise<ExecutiveSourceLookupItem[]> => {
  try {
    const data = await withSignal(
      MemberService.getApiMemberLookupSource(keyword.trim() || undefined, 20),
      signal,
    );
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return handleApiError(error, "Không thể tra cứu hội viên nguồn.");
  }
};

export const importCommitteeCsv = async (
  file: File,
): Promise<ExecutiveCsvImportResult> => {
  try {
    return await MemberService.postApiMemberImportCsv({ File: file });
  } catch (error) {
    return handleApiError(error, "Import CSV ban chấp hành thất bại.");
  }
};
