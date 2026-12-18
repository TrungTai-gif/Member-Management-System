import { toWildcard, WILDCARD } from "../types/api";
import { EnterpriseFormValues } from "../types/typesCustomer";
import { mapApiToForm, mapFormToApi } from "../utils/mapper/mapperEnterprise";
import { toast } from "../utils/toast";
import {
  ApiStatusError,
  handleApiError,
  showApiErrorToast,
  withSignal,
} from "./apiHelper";
import { invalidateCategoryCache } from "./categoryCache";
import { EnterpriseCustomerService, type MemberCsvImportResult } from "./generated";

export type { MemberCsvImportResult };

export const addEnterpriseCustomer = async (customer: EnterpriseFormValues) => {
  // Thêm mới khách hàng doanh nghiệp qua service tự sinh
  const data = mapFormToApi(customer);
  try {
    const result = await EnterpriseCustomerService.postApiEnterpriseCustomer(
      data
    );
    if ((result as unknown) === false) throw new Error("Thêm khách hàng doanh nghiệp thất bại");
    if (result && !result.loginCode && result.nameVi) {
      throw new ApiStatusError(result.nameVi, 400);
    }
    toast.success(
      `Đã thêm khách hàng doanh nghiệp ${result?.loginCode ?? customer.loginCode} ${result?.nameVi ?? customer.nameVi}`
    );
    invalidateCategoryCache(["enterprises"]);
    return result ? mapApiToForm(result) : mapApiToForm(data as any);
  } catch (error) {
    showApiErrorToast(toast.error, error, "Thêm khách hàng doanh nghiệp thất bại");
    return handleApiError(error, "Thêm khách hàng doanh nghiệp thất bại");
  }
};

export const getEnterpriseCustomer = async (
  loginCode: string,
  signal?: AbortSignal,
) => {
  // Lấy chi tiết thông tin khách hàng doanh nghiệp theo mã qua service tự sinh
  try {
    const data = await withSignal(
      EnterpriseCustomerService.getApiEnterpriseCustomerBylogincode(loginCode),
      signal,
    );
    if (!data) {
      throw new ApiStatusError("Lấy thông tin khách hàng thất bại", 404);
    }
    return mapApiToForm(data);
  } catch (error) {
    return handleApiError(error, "Lấy thông tin khách hàng thất bại");
  }
};

export const putEnterpriseCustomer = async (customer: EnterpriseFormValues) => {
  // Cập nhật thông tin khách hàng doanh nghiệp qua service tự sinh
  const data = mapFormToApi(customer);
  try {
    const result = await EnterpriseCustomerService.putApiEnterpriseCustomer(
      customer.loginCode,
      data
    );
    if (result === false) throw new Error("Cập nhật khách hàng doanh nghiệp thất bại");
    toast.success(`${data.loginCode} - ${data.nameVi}`, "Đã cập nhật");
    invalidateCategoryCache(["enterprises"]);
    return result ?? { msg: "Updated" };
  } catch (error) {
    showApiErrorToast(toast.error, error, "Cập nhật khách hàng doanh nghiệp thất bại");
    return handleApiError(error, "Cập nhật thất bại");
  }
};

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
  // Lấy danh sách khách hàng doanh nghiệp có phân trang và bộ lọc qua service tự sinh
  try {
    const promise = EnterpriseCustomerService.getApiEnterpriseCustomer(
      pageNumber,
      pageSize,
      toWildcard(field),
      toWildcard(market),
      toWildcard(targetCustomer),
      toWildcard(address),
      searchText?.trim() || WILDCARD
    );
    const data = await withSignal(promise, signal);
    return Array.isArray(data) ? data.map(mapApiToForm) : [];
  } catch (error) {
    return handleApiError(
      error,
      "Lấy danh sách khách hàng doanh nghiệp thất bại"
    );
  }
};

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
  // Lấy tổng số lượng khách hàng doanh nghiệp theo bộ lọc qua service tự sinh
  try {
    const promise = EnterpriseCustomerService.getApiEnterpriseCustomerCount(
      toWildcard(field),
      toWildcard(market),
      toWildcard(targetCustomer),
      toWildcard(address),
      searchText?.trim() || WILDCARD
    );
    const data = await withSignal(promise, signal);
    const count = typeof data === "number" ? data : data?.count ?? data?.total;
    if (typeof count !== "number") throw new Error("Số lượng khách hàng doanh nghiệp không hợp lệ.");
    return count;
  } catch (error) {
    return handleApiError(error, "Phân trang thất bại");
  }
};

export const deleteEnterpriseCustomer = async (loginCode: string) => {
  // Xóa khách hàng doanh nghiệp theo mã qua service tự sinh
  try {
    const res = await EnterpriseCustomerService.deleteApiEnterpriseCustomer(
      loginCode
    );
    if (res === false) throw new Error("Không thể xóa khách hàng doanh nghiệp.");
    toast.success(`Đã xóa khách hàng doanh nghiệp ${loginCode}`);
    invalidateCategoryCache(["enterprises"]);
    return res ?? { success: true };
  } catch (error) {
    toast.error(`Xóa khách hàng doanh nghiệp ${loginCode} thất bại`);
    return handleApiError(error, "Xóa khách hàng doanh nghiệp thất bại");
  }
};

/** Nhập danh sách doanh nghiệp từ file CSV (kích hoạt sau khi đóng phí & gửi VietQR nếu cấu hình). */
export const importEnterpriseCsv = async (
  file: File,
  activateOnlyAfterPayment = true,
  sendPaymentEmail = true,
): Promise<MemberCsvImportResult> => {
  try {
    return await EnterpriseCustomerService.postApiEnterpriseCustomerImportCsv(
      activateOnlyAfterPayment,
      sendPaymentEmail,
      { File: file },
    );
  } catch (error) {
    return handleApiError(error, "Nhập file CSV doanh nghiệp thất bại.");
  }
};
