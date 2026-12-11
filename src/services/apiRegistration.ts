import { ApiStatusError, handleApiError, isAbortError, withSignal } from "./apiHelper";
import {
  ApiError,
  Gender,
  RegistrationService,
  type EnterpriseRegistrationRequest,
  type IndividualRegistrationRequest,
  type PublicRegistrationInfoResponse,
  type RegistrationDuplicateCheckResponse,
  type RegistrationStatusResponse,
  type RegistrationSubmissionResponse,
} from "./generated";

export { Gender };
export type {
  EnterpriseRegistrationRequest,
  IndividualRegistrationRequest,
  PublicRegistrationInfoResponse,
  RegistrationDuplicateCheckResponse,
  RegistrationStatusResponse,
  RegistrationSubmissionResponse,
};

export type EnterpriseWithFilePayload = {
  NameVi?: string;
  NameEn?: string;
  ShortName?: string;
  HeadOffice?: string;
  TransactionOffice?: string;
  TaxCode?: string;
  Phone?: string;
  Email?: string;
  Website?: string;
  Fanpage?: string;
  FoundedDate?: string;
  Industry?: string;
  Field?: string;
  Size?: string;
  Markets?: Array<string>;
  TargetCustomers?: Array<string>;
  MemberTierId?: number;
  IsAffiliate?: boolean;
  LeaderName?: string;
  LeaderPosition?: string;
  LeaderPhone?: string;
  LeaderEmail?: string;
  LeaderGender?: Gender;
  LeaderBirthday?: string;
  BusinessLicenseFile?: Blob;
};

/** Lấy danh sách hạng thành viên & chính sách ước tính phí năm đầu công khai. */
export const getPublicRegistrationInfo = async (
  signal?: AbortSignal,
): Promise<PublicRegistrationInfoResponse> => {
  try {
    return await withSignal(RegistrationService.getApiRegistrationTiers(), signal);
  } catch (error) {
    return handleApiError(error, "Không thể tải thông tin đăng ký hội viên.");
  }
};

/** Kiểm tra trùng email / mã số thuế realtime trước khi nộp hồ sơ. */
export const checkRegistrationDuplicate = async (
  params: {
    email?: string;
    taxCode?: string;
    memberType?: "Enterprise" | "Individual";
  },
  signal?: AbortSignal,
): Promise<RegistrationDuplicateCheckResponse> => {
  try {
    return await withSignal(
      RegistrationService.getApiRegistrationCheckDuplicate(
        params.email?.trim() || undefined,
        params.taxCode?.trim() || undefined,
        params.memberType,
      ),
      signal,
    );
  } catch (error) {
    return handleApiError(error, "Không thể kiểm tra trùng dữ liệu.");
  }
};

/** Gửi hồ sơ đăng ký hội viên Doanh nghiệp (JSON). */
export const registerEnterprise = async (
  payload: EnterpriseRegistrationRequest,
): Promise<RegistrationSubmissionResponse> => {
  try {
    return await RegistrationService.postApiRegistrationEnterprise(payload);
  } catch (error) {
    return handleApiError(error, "Gửi hồ sơ đăng ký doanh nghiệp thất bại.");
  }
};

/** Gửi hồ sơ đăng ký hội viên Doanh nghiệp kèm tệp Giấy phép kinh doanh. */
export const registerEnterpriseWithFile = async (
  payload: EnterpriseWithFilePayload,
): Promise<RegistrationSubmissionResponse> => {
  try {
    return await RegistrationService.postApiRegistrationEnterpriseWithFile(payload);
  } catch (error) {
    return handleApiError(error, "Gửi hồ sơ đăng ký doanh nghiệp thất bại.");
  }
};

/** Gửi hồ sơ đăng ký hội viên Cá nhân. */
export const registerIndividual = async (
  payload: IndividualRegistrationRequest,
): Promise<RegistrationSubmissionResponse> => {
  try {
    return await RegistrationService.postApiRegistrationIndividual(payload);
  } catch (error) {
    return handleApiError(error, "Gửi hồ sơ đăng ký cá nhân thất bại.");
  }
};

/** Tra cứu tiến độ hồ sơ công khai theo mã hồ sơ (DK...). */
export const getRegistrationStatus = async (
  registrationCode: string,
  signal?: AbortSignal,
): Promise<RegistrationStatusResponse | null> => {
  try {
    return await withSignal(
      RegistrationService.getApiRegistrationStatus(registrationCode.trim()),
      signal,
    );
  } catch (error) {
    if (
      !isAbortError(error) &&
      ((error instanceof ApiError && error.status === 404) ||
        (error instanceof ApiStatusError && error.status === 404))
    ) {
      return null;
    }
    return handleApiError(error, "Không thể tra cứu trạng thái hồ sơ đăng ký.");
  }
};

