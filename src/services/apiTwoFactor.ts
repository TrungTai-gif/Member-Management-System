import { LoginApiResponse } from "../types/auth";
import {
  ApiStatusError,
  extractReasonFromBody,
  handleApiError,
  withSignal,
} from "./apiHelper";
import { ApiError, AuthenticateService, TwoFactorService } from "./generated";
import type {
  AdminForgotPasswordResponse,
  AdminResetPasswordResponse,
  AdminResetTwoFactorResponse,
  AdminVerifyResetOtpResponse,
  AdminVerifyResetTwoFactorResponse,
} from "./generated";

export type TwoFactorStatus = {
  twoFactorEnabled: boolean;
  hasEmail: boolean;
  lastAccess: string | null;
};

export type TwoFactorSetupData = {
  setupUri: string;
  manualSetupKey: string;
  expiresAt: string | null;
};

export const getTwoFactorStatus = async (
  signal?: AbortSignal,
): Promise<TwoFactorStatus> => {
  try {
    const data = await withSignal(TwoFactorService.getApi2FaStatus(), signal);
    return {
      twoFactorEnabled: Boolean(data?.twoFactorEnabled),
      hasEmail: Boolean(data?.hasEmail),
      lastAccess: typeof data?.lastAccess === "string" ? data.lastAccess : null,
    };
  } catch (error) {
    return handleApiError(error, "Không thể kiểm tra trạng thái xác thực 2 bước.");
  }
};

export const setupTwoFactor = async (): Promise<TwoFactorSetupData> => {
  try {
    const data = await TwoFactorService.postApi2FaSetup();
    if (!data?.setupUri || !data?.manualSetupKey) {
      throw new Error("Dữ liệu thiết lập 2FA không hợp lệ.");
    }
    return {
      setupUri: String(data.setupUri),
      manualSetupKey: String(data.manualSetupKey),
      expiresAt: typeof data.expiresAt === "string" ? data.expiresAt : null,
    };
  } catch (error) {
    return handleApiError(error, "Không thể khởi tạo mã QR xác thực 2 bước.");
  }
};

export const confirmTwoFactor = async (code: string): Promise<void> => {
  try {
    await TwoFactorService.postApi2FaConfirm({ code: code.trim() });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 400 || error.status === 401)) {
      const reason = extractReasonFromBody(error.body);
      throw new ApiStatusError(
        reason || "Mã xác thực 6 số không đúng hoặc đã hết hạn.",
        error.status,
      );
    }
    return handleApiError(error, "Xác nhận kích hoạt 2FA thất bại.");
  }
};

export const disableTwoFactor = async (
  password: string,
  code: string,
): Promise<void> => {
  try {
    await TwoFactorService.postApi2FaDisable({
      password,
      code: code.trim(),
    });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 400 || error.status === 401)) {
      const reason = extractReasonFromBody(error.body);
      throw new ApiStatusError(
        reason || "Mật khẩu hoặc mã xác thực không đúng.",
        error.status,
      );
    }
    return handleApiError(error, "Tắt xác thực 2 bước thất bại.");
  }
};

export const verifyTwoFactorLogin = async (
  tempToken: string,
  code: string,
): Promise<LoginApiResponse> => {
  try {
    const data = await TwoFactorService.postApi2FaVerifyLogin({
      tempToken,
      code: code.trim(),
    });
    if (!data || typeof data !== "object" || typeof data.fullName !== "string") {
      throw new Error("Phản hồi xác thực 2FA không hợp lệ.");
    }
    return {
      token: typeof data.token === "string" ? data.token : "",
      fullName: data.fullName,
      username: typeof data.username === "string" ? data.username : undefined,
      ...(data.roleName !== undefined ? { roleName: data.roleName } : {}),
      ...(data.avatarUrl !== undefined ? { avatar: data.avatarUrl } : {}),
      ...(data.lastAccess !== undefined ? { lastAccess: data.lastAccess } : {}),
      ...(typeof data.canCheckIn === "boolean"
        ? { canCheckIn: data.canCheckIn }
        : {}),
      permisions: Array.isArray(data.permisions) ? data.permisions : [],
    };
  } catch (error) {
    if (error instanceof ApiError && (error.status === 400 || error.status === 401)) {
      const reason = extractReasonFromBody(error.body);
      throw new ApiStatusError(
        reason || "Mã xác thực không đúng hoặc phiên tạm đã hết hạn.",
        error.status,
      );
    }
    return handleApiError(error, "Xác thực 2 bước thất bại.");
  }
};

export const adminResetTwoFactor = async (
  userName: string,
): Promise<AdminResetTwoFactorResponse> => {
  try {
    return await TwoFactorService.postApi2FaAdminReset(userName);
  } catch (error) {
    return handleApiError(error, "Không thể đặt lại 2FA cho tài khoản này.");
  }
};

export const requestAdminPasswordReset = async (
  userNameOrEmail: string,
): Promise<AdminForgotPasswordResponse> => {
  try {
    return await AuthenticateService.postApiAuthenticateAdminForgotPassword({
      userNameOrEmail: userNameOrEmail.trim(),
    });
  } catch (error) {
    if (error instanceof ApiError && [400, 404, 429].includes(error.status)) {
      const reason = extractReasonFromBody(error.body);
      throw new ApiStatusError(reason || "Không thể gửi yêu cầu đặt lại mật khẩu Admin.", error.status);
    }
    return handleApiError(error, "Không thể gửi yêu cầu đặt lại mật khẩu Admin.");
  }
};

export const verifyAdminResetOtp = async (
  userNameOrEmail: string,
  otp: string,
): Promise<AdminVerifyResetOtpResponse> => {
  try {
    const res = await AuthenticateService.postApiAuthenticateAdminVerifyOtp({
      userNameOrEmail: userNameOrEmail.trim(),
      otp: otp.trim(),
    });
    if (res?.valid === false) {
      throw new ApiStatusError(res.message || "Mã OTP không đúng hoặc đã hết hạn.", 400);
    }
    return res;
  } catch (error) {
    if (error instanceof ApiStatusError) throw error;
    if (error instanceof ApiError && [400, 404, 429].includes(error.status)) {
      const reason = extractReasonFromBody(error.body);
      throw new ApiStatusError(
        reason || "Mã OTP không đúng hoặc đã hết hạn.",
        error.status,
      );
    }
    return handleApiError(error, "Không thể xác thực mã OTP email.");
  }
};

export const verifyAdminResetTwoFactor = async (payload: {
  userNameOrEmail: string;
  otp?: string;
  resetToken?: string;
  totpCode: string;
}): Promise<AdminVerifyResetTwoFactorResponse> => {
  try {
    const res = await AuthenticateService.postApiAuthenticateAdminVerify2Fa({
      userNameOrEmail: payload.userNameOrEmail.trim(),
      ...(payload.otp?.trim() ? { otp: payload.otp.trim() } : {}),
      ...(payload.resetToken?.trim() ? { resetToken: payload.resetToken.trim() } : {}),
      totpCode: payload.totpCode.trim(),
    });
    if (res?.valid === false) {
      throw new ApiStatusError(
        res.message || "Mã xác thực Authenticator không đúng.",
        401,
      );
    }
    return res;
  } catch (error) {
    if (error instanceof ApiStatusError) throw error;
    if (error instanceof ApiError && [400, 401, 404, 429].includes(error.status)) {
      const reason = extractReasonFromBody(error.body);
      throw new ApiStatusError(
        reason || "Mã xác thực Authenticator không đúng.",
        error.status,
      );
    }
    return handleApiError(error, "Không thể xác thực mã 2FA.");
  }
};

export const resetAdminPassword = async (payload: {
  userNameOrEmail: string;
  otp?: string;
  resetToken?: string;
  newPassword: string;
  totpCode?: string;
}): Promise<AdminResetPasswordResponse> => {
  try {
    return await AuthenticateService.postApiAuthenticateAdminResetPassword({
      userNameOrEmail: payload.userNameOrEmail.trim(),
      ...(payload.otp?.trim() ? { otp: payload.otp.trim() } : {}),
      ...(payload.resetToken?.trim() ? { resetToken: payload.resetToken.trim() } : {}),
      newPassword: payload.newPassword,
      ...(payload.totpCode?.trim() ? { totpCode: payload.totpCode.trim() } : {}),
    });
  } catch (error) {
    if (error instanceof ApiError && [400, 401, 404, 429].includes(error.status)) {
      const reason = extractReasonFromBody(error.body);
      throw new ApiStatusError(
        reason || "Không thể đặt lại mật khẩu. Vui lòng thử lại.",
        error.status,
      );
    }
    return handleApiError(error, "Đặt lại mật khẩu Admin thất bại.");
  }
};
