import { toast } from "../utils/toast";
import { ApiStatusError, handleApiError, showApiErrorToast } from "./apiHelper";
import { ApiError, TwoFactorService } from "./generated";

export type TwoFactorSetupResponse = {
  setupUri: string;
  manualSetupKey: string;
  expiresAt: string;
};

// Gọi POST /api/2fa/setup để lấy URI tạo mã QR và khóa nhập tay.
export const setupTwoFactor = async (): Promise<TwoFactorSetupResponse> => {
  try {
    const data = await TwoFactorService.postApi2FaSetup();
    if (
      !data ||
      typeof data.setupUri !== "string" ||
      typeof data.manualSetupKey !== "string" ||
      typeof data.expiresAt !== "string"
    ) {
      throw new Error("Dữ liệu thiết lập 2FA từ máy chủ không hợp lệ.");
    }
    return {
      setupUri: data.setupUri,
      manualSetupKey: data.manualSetupKey,
      expiresAt: data.expiresAt,
    };
  } catch (error) {
    if (error instanceof ApiError && error.status === 500) {
      const msg =
        "Không thể khởi tạo 2FA. Vui lòng kiểm tra tài khoản đã có Email hợp lệ chưa.";
      toast.error(msg);
      throw new ApiStatusError(msg, 500);
    }
    showApiErrorToast(toast.error, error, "Không thể khởi tạo mã QR 2FA.");
    return handleApiError(error, "Không thể khởi tạo mã QR 2FA.");
  }
};

// Gọi POST /api/2fa/confirm kèm mã OTP 6 số để kích hoạt 2FA.
export const confirmTwoFactor = async (code: string): Promise<string> => {
  const normalizedCode = code.trim();
  if (!/^\d{6}$/.test(normalizedCode)) {
    throw new Error("Mã xác thực OTP phải gồm đúng 6 chữ số.");
  }

  try {
    const data = await TwoFactorService.postApi2FaConfirm({
      code: normalizedCode,
    });
    toast.success("Đã bật xác thực hai lớp (2FA) thành công!");
    return typeof data?.message === "string"
      ? data.message
      : "Two-factor authentication has been enabled.";
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) {
      const msg = "Mã OTP không đúng hoặc đã hết hạn.";
      toast.error(msg);
      throw new ApiStatusError(msg, 400);
    }
    showApiErrorToast(toast.error, error, "Xác nhận bật 2FA thất bại.");
    return handleApiError(error, "Xác nhận bật 2FA thất bại.");
  }
};
