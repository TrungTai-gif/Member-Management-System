import { toWildcard, WILDCARD } from "../types/api";
import { IndividualFormState } from "../types/typesCustomer";
import {
  mapApiToFormIndividual,
  mapFormToApiIndividual,
} from "../utils/mapper/mapperIndividual";
import { toast } from "../utils/toast";
import {
  ApiStatusError,
  handleApiError,
  showApiErrorToast,
  withSignal,
} from "./apiHelper";
import { IndividualService, type MemberCsvImportResult } from "./generated";

export type { MemberCsvImportResult };

export const addIndividualCustomer = async (customer: IndividualFormState) => {
  // Thêm mới khách hàng cá nhân qua service tự sinh
  const data = mapFormToApiIndividual(customer);
  try {
    const result = await IndividualService.postApiIndividual(data);
    if (result === false) throw new Error("Thêm khách hàng cá nhân thất bại");
    if (typeof result === "string" && result.toLowerCase() !== "added") {
      throw new Error(result);
    }
    toast.success(`Đã thêm khách hàng ${data.loginCode} ${data.fullName}`);
    return result ?? "Added";
  } catch (error) {
    showApiErrorToast(toast.error, error, "Thêm khách hàng cá nhân thất bại");
    return handleApiError(error, "Thêm khách hàng cá nhân thất bại");
  }
};

export const getIndividualCustomer = async (
  loginCode: string,
  signal?: AbortSignal,
) => {
  // Lấy chi tiết thông tin khách hàng cá nhân theo mã qua service tự sinh
  try {
    const data = await withSignal(
      IndividualService.getApiIndividualBylogincode(loginCode),
      signal,
    );
    if (!data) {
      throw new ApiStatusError("Lấy thông tin khách hàng thất bại", 404);
    }
    return mapApiToFormIndividual(data);
  } catch (error) {
    return handleApiError(error, "Lấy thông tin khách hàng thất bại");
  }
};

export const putIndividualCustomer = async (customer: IndividualFormState) => {
  // Cập nhật thông tin khách hàng cá nhân qua service tự sinh
  const data = mapFormToApiIndividual(customer);
  try {
    const result = await IndividualService.putApiIndividual(
      customer.loginCode,
      data
    );
    if (result === false) throw new Error("Cập nhật khách hàng cá nhân thất bại");
    toast.success(`${data.loginCode} ${data.fullName}`, "Đã cập nhật");
    return result ?? { msg: "Updated" };
  } catch (error) {
    showApiErrorToast(toast.error, error, "Cập nhật khách hàng cá nhân thất bại");
    return handleApiError(error, "Cập nhật thất bại");
  }
};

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
  // Lấy danh sách khách hàng cá nhân có phân trang và bộ lọc qua service tự sinh
  try {
    const promise = IndividualService.getApiIndividual(
      pageNumber,
      pageSize,
      toWildcard(industry),
      toWildcard(field),
      toWildcard(boardTitle),
      searchText?.trim() || WILDCARD
    );
    const data = await withSignal(promise, signal);
    return Array.isArray(data) ? data.map(mapApiToFormIndividual) : [];
  } catch (error) {
    return handleApiError(error, "Lấy danh sách khách hàng cá nhân thất bại");
  }
};

export interface getCountIndividualPros {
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
}: getCountIndividualPros = {}) => {
  // Lấy tổng số lượng khách hàng cá nhân theo bộ lọc qua service tự sinh
  try {
    const promise = IndividualService.getApiIndividualCount(
      toWildcard(industry),
      toWildcard(field),
      toWildcard(boardTitle),
      searchText?.trim() || WILDCARD
    );
    const data = await withSignal(promise, signal);
    const count = typeof data === "number" ? data : data?.count ?? data?.total;
    if (typeof count !== "number") throw new Error("Số lượng khách hàng cá nhân không hợp lệ.");
    return count;
  } catch (error) {
    return handleApiError(error, "Lấy số lượng khách hàng cá nhân thất bại");
  }
};

export const deleteIndividualCustomer = async (loginCode: string) => {
  // Xóa khách hàng cá nhân theo mã qua service tự sinh
  try {
    const res = await IndividualService.deleteApiIndividual(loginCode);
    if (res === false) throw new Error("Không thể xóa khách hàng cá nhân.");
    toast.success(`Đã xóa khách hàng cá nhân ${loginCode} thành công!`);
    return res ?? { success: true };
  } catch (error) {
    toast.error(`Xóa khách hàng cá nhân ${loginCode} thất bại`);
    return handleApiError(error, "Xóa khách hàng cá nhân thất bại");
  }
};

/** Nhập danh sách hội viên cá nhân từ file CSV. */
export const importIndividualCsv = async (
  file: File,
  activateOnlyAfterPayment = true,
  sendPaymentEmail = true,
): Promise<MemberCsvImportResult> => {
  try {
    return await IndividualService.postApiIndividualImportCsv(
      activateOnlyAfterPayment,
      sendPaymentEmail,
      { File: file },
    );
  } catch (error) {
    return handleApiError(error, "Nhập file CSV cá nhân thất bại.");
  }
};
