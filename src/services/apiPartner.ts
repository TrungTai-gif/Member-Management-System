import { WILDCARD } from "../types/api";
import { Partner, PartnerType } from "../types/typesPartner";
import {
  getEnterpriseNumber,
  getInternationalNumber,
  mapApiToFormPartner,
  mapFormToApiPartner,
} from "../utils/mapper/mapperPartner";
import {
  ApiStatusError,
  handleApiError,
  showApiErrorToast,
  withSignal,
} from "./apiHelper";
import {
  ApiError,
  CustomerPartner,
  IndividualPartner,
  PartnerService,
} from "./generated";
import { toast } from "../utils/toast";

export interface getListPartnerProps {
  pageNumber?: number;
  pageSize?: number;
  isEnterprise?: number | string;
  isInternational?: number | string;
  searchText?: string;
  signal?: AbortSignal;
}

export const getListPartner = async ({
  pageNumber = 1,
  pageSize = 6,
  isEnterprise = 0,
  isInternational = 0,
  searchText,
  signal,
}: getListPartnerProps = {}): Promise<Partner[]> => {
  // Lấy danh sách đối tác có phân trang và bộ lọc qua service tự sinh
  try {
    const promise = PartnerService.getApiPartnerPartners(
      pageNumber,
      pageSize,
      getEnterpriseNumber(isEnterprise),
      getInternationalNumber(isInternational),
      searchText?.trim() || WILDCARD,
    );
    const data = await withSignal(promise, signal);
    return Array.isArray(data) ? data.map(mapApiToFormPartner) : [];
  } catch (error) {
    return handleApiError(error, "Lấy danh sách đối tác thất bại");
  }
};

export interface getCountPartnerProps {
  isEnterprise?: number | string;
  isInternational?: number | string;
  searchText?: string;
  signal?: AbortSignal;
}

export const getCountPartner = async ({
  isEnterprise = 0,
  isInternational = 0,
  searchText,
  signal,
}: getCountPartnerProps = {}): Promise<number> => {
  // Lấy tổng số lượng đối tác theo bộ lọc qua service tự sinh
  try {
    const promise = PartnerService.getApiPartnerPartnersCount(
      getEnterpriseNumber(isEnterprise),
      getInternationalNumber(isInternational),
      searchText?.trim() || WILDCARD,
    );
    const data = await withSignal(promise, signal);
    const count = typeof data === "number" ? data : data?.count ?? data?.total;
    if (typeof count !== "number") throw new Error("Số lượng đối tác không hợp lệ.");
    return count;
  } catch (error) {
    return handleApiError(error, "Lấy số lượng đối tác thất bại");
  }
};

export const addPartnerApi = async (partner: Partner): Promise<Partner> => {
  // Thêm mới đối tác vào hệ thống theo đúng endpoint cá nhân hoặc doanh nghiệp
  const payload = mapFormToApiPartner(partner);
  try {
    const dataResult =
      partner.partnerType === "company"
        ? await PartnerService.postApiPartnerCustomerPartner(
            payload as CustomerPartner,
          )
        : await PartnerService.postApiPartner(payload as IndividualPartner);
    if (dataResult === false) throw new Error("Thêm đối tác thất bại");
    if (
      dataResult &&
      typeof dataResult === "object" &&
      "loginCode" in dataResult &&
      !dataResult.loginCode
    ) {
      throw new ApiStatusError(
        "Thêm đối tác thất bại: Không thể lưu thông tin đối tác, vui lòng thử lại sau.",
        500,
      );
    }
    const saved = dataResult ? mapApiToFormPartner(dataResult) : partner;
    toast.success(`Đã thêm đối tác ${saved.loginCode} - ${saved.name}`);
    return saved;
  } catch (error) {
    showApiErrorToast(toast.error, error, "Thêm đối tác thất bại");
    return handleApiError(error, "Thêm đối tác thất bại");
  }
};

export const addPartner = addPartnerApi;

export const updatePartnerApi = async (
  loginCode: string,
  partner: Partner,
): Promise<Partner> => {
  // Cập nhật thông tin đối tác theo mã qua đúng endpoint cá nhân hoặc doanh nghiệp
  const payload = mapFormToApiPartner(partner);
  try {
    const data =
      partner.partnerType === "company"
        ? await PartnerService.putApiPartnerCustomerPartner(
            loginCode,
            payload as CustomerPartner,
          )
        : await PartnerService.putApiPartner(
            loginCode,
            payload as IndividualPartner,
          );
    if (data === false) throw new Error("Cập nhật đối tác thất bại");
    if (
      data &&
      typeof data === "object" &&
      "loginCode" in data &&
      !data.loginCode
    ) {
      throw new ApiStatusError(
        "Cập nhật đối tác thất bại: Không thể lưu thông tin đối tác, vui lòng thử lại sau.",
        500,
      );
    }
    const updated = data ? mapApiToFormPartner(data) : partner;
    toast.success(`${updated.loginCode} - ${updated.name}`, "Đã cập nhập");
    return updated;
  } catch (error) {
    showApiErrorToast(toast.error, error, "Cập nhật đối tác thất bại");
    return handleApiError(error, "Cập nhật đối tác thất bại");
  }
};

export const updatePartner = updatePartnerApi;

export const getPartnerByCode = async (
  loginCode: string,
  signal?: AbortSignal,
  partnerType?: PartnerType,
): Promise<Partner> => {
  // Dùng đúng endpoint theo loại; dự phòng dò 2 endpoint khi mở trực tiếp qua URL.
  try {
    const loaders =
      partnerType === "company"
        ? [() => PartnerService.getApiPartnerCustomer(loginCode)]
        : partnerType === "individual"
          ? [() => PartnerService.getApiPartnerPartner(loginCode)]
          : [
              () => PartnerService.getApiPartnerCustomer(loginCode),
              () => PartnerService.getApiPartnerPartner(loginCode),
            ];
    for (const load of loaders) {
      try {
        const data = await withSignal(load(), signal);
        if (data?.loginCode?.toLowerCase() === loginCode.toLowerCase()) {
          return mapApiToFormPartner(data);
        }
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) continue;
        throw err;
      }
    }
    throw new ApiStatusError("Lấy thông tin đối tác thất bại", 404);
  } catch (error) {
    return handleApiError(error, "Lấy thông tin đối tác thất bại");
  }
};

export const getPartner = getPartnerByCode;

export const deletePartnerApi = async (
  loginCode: string,
  partnerType?: PartnerType,
): Promise<boolean> => {
  // Xóa đối tác khỏi hệ thống theo mã qua đúng endpoint cá nhân hoặc doanh nghiệp
  try {
    const result =
      partnerType === "company"
        ? await PartnerService.deleteApiPartnerCustomerPartner(loginCode)
        : await PartnerService.deleteApiPartner(loginCode);
    if (result === false) {
      throw new ApiStatusError(
        "Xóa đối tác thất bại: Không tìm thấy hoặc không thể xóa đối tác.",
        404,
      );
    }
    toast.success(`Đã xóa đối tác ${loginCode}`);
    return true;
  } catch (error) {
    showApiErrorToast(toast.error, error, "Xóa đối tác thất bại");
    return handleApiError(error, "Xóa đối tác thất bại");
  }
};

export const deletePartner = deletePartnerApi;
