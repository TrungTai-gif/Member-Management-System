import type { VerifyAuthResponse } from "../types/auth";
import { toast } from "../utils/toast";
import {
  ApiStatusError,
  handleApiError,
  isAbortError,
  showApiErrorToast,
  withSignal,
} from "./apiHelper";
import {
  AdminAccountService,
  ApiError,
  AuthenticateService,
  OpenAPI,
} from "./generated";
import { request as __request } from "./generated/core/request";

export type MyProfileData = {
  username: string;
  fullName: string;
  email: string;
  phone: string;
  roleId?: number | null;
  roleName: string;
  isActive?: boolean;
  avatar: string | null;
};

export type UpdateMyProfilePayload = {
  username?: string;
  fullName: string;
  email?: string;
  phone: string;
  roleId?: number | null;
  isActive?: boolean;
  newPassword?: string;
  avatarImage?: File;
};

const authApi = async (
  signal?: AbortSignal,
): Promise<VerifyAuthResponse | null> => {
  // Xác thực phiên hiện tại qua HttpOnly Cookie với máy chủ (/api/Authenticate/verify).
  try {
    const promise = AuthenticateService.getApiAuthenticateVerify();
    const data = await withSignal(promise, signal);
    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data) ||
      data.valid === false ||
      data.status === false
    ) {
      return null;
    }
    return data as VerifyAuthResponse;
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 403)
    ) {
      return null;
    }
    return handleApiError(error, "Không thể kiểm tra phiên đăng nhập");
  }
};

export const logoutApi = async (): Promise<void> => {
  // Đăng xuất khỏi máy chủ để xóa HttpOnly Cookie (/api/Authenticate/logout).
  try {
    await AuthenticateService.postApiAuthenticateLogout();
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 404)
    ) {
      return;
    }
    console.error("Không thể đăng xuất trên máy chủ:", error);
  }
};

export default authApi;

export const getProfile = async (
  loginCode: string,
  signal?: AbortSignal,
) => {
  // Lấy thông tin hồ sơ tài khoản qua AuthenticateService với AbortSignal.
  try {
    const data = await withSignal(
      AuthenticateService.getApiAuthenticateProfile(loginCode),
      signal,
    );
    if (!data || typeof data !== "object" || Array.isArray(data) || data.memberCode === null) {
      throw new Error("Không thể lấy thông tin profile");
    }
    return data;
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    toast.error("Không thể lấy thông tin cá nhân");
    throw new Error("Không thể lấy thông tin profile");
  }
};

export const getMyProfile = async (
  username: string,
  signal?: AbortSignal,
): Promise<MyProfileData> => {
  // Lấy thông tin hồ sơ của tài khoản đang đăng nhập qua AdminAccountService.
  const targetUsername = username.trim();
  if (!targetUsername) {
    throw new Error("Không xác định được tên đăng nhập hiện tại.");
  }
  try {
    const promise = AdminAccountService.getApiAdminAccountByusername(targetUsername);
    const data = (await withSignal(promise, signal)) as any;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Phản hồi hồ sơ cá nhân không hợp lệ.");
    }
    return {
      username: data?.username ?? data?.userName ?? targetUsername,
      fullName: data?.fullName ?? data?.name ?? "",
      email: data?.email ?? data?.username ?? data?.userName ?? targetUsername,
      phone: data?.phone ?? "",
      roleId: data?.roleId ?? data?.role ?? null,
      roleName:
        data?.roleName ?? (typeof data?.role === "string" ? data.role : ""),
      ...(data?.isActive !== undefined ? { isActive: Boolean(data.isActive) } : {}),
      avatar: data?.avatarUrl ?? null,
    };
  } catch (error) {
    return handleApiError(error, "Không thể tải hồ sơ cá nhân");
  }
};

export const updateMyProfile = async (
  payload: UpdateMyProfilePayload,
): Promise<MyProfileData> => {
  // Cập nhật thông tin hồ sơ & mật khẩu mới của tài khoản đang đăng nhập qua AdminAccountService.
  const targetUsername = (payload.username ?? "").trim();
  if (!targetUsername) {
    throw new Error("Không xác định được tên đăng nhập hiện tại.");
  }
  const formData: Record<string, unknown> = {
    UserName: targetUsername,
    FullName: payload.fullName,
    Phone: payload.phone,
  };
  if (payload.email !== undefined) {
    formData.Email = payload.email;
  }
  if (payload.roleId != null) {
    formData.RoleId = Number(payload.roleId);
  }
  if (payload.isActive !== undefined) {
    formData.IsActive = Boolean(payload.isActive);
  }
  if (payload.newPassword) {
    formData.Password = payload.newPassword;
  }
  if (payload.avatarImage) {
    formData.AvatarImage = payload.avatarImage;
  }

  try {
    const data = (await AdminAccountService.putApiAdminAccount(
      targetUsername,
      formData as any,
    )) as any;
    toast.success("Cập nhật hồ sơ cá nhân thành công");
    return {
      username: data?.username ?? data?.userName ?? targetUsername,
      fullName: data?.fullName ?? payload.fullName,
      email:
        data?.email ??
        payload.email ??
        data?.username ??
        data?.userName ??
        targetUsername,
      phone: data?.phone ?? payload.phone,
      roleId: data?.roleId ?? data?.role ?? payload.roleId ?? null,
      roleName:
        data?.roleName ?? (typeof data?.role === "string" ? data.role : ""),
      ...(data?.isActive !== undefined
        ? { isActive: Boolean(data.isActive) }
        : payload.isActive !== undefined
          ? { isActive: payload.isActive }
          : {}),
      avatar: data?.avatarUrl ?? null,
    };
  } catch (error) {
    showApiErrorToast(toast.error, error, "Cập nhật hồ sơ cá nhân thất bại");
    return handleApiError(error, "Cập nhật hồ sơ cá nhân thất bại");
  }
};

export const requestPasswordReset = async (email: string): Promise<void> => {
  // Gửi yêu cầu cấp mã xác nhận đặt lại mật khẩu qua API (dùng MSW khi BE chưa mở endpoint).
  try {
    await __request(OpenAPI, {
      method: "POST",
      url: "/api/Authenticate/forgot-password",
      body: { email: email.trim() },
      mediaType: "application/json",
    });
  } catch (error) {
    return handleApiError(error, "Không thể gửi mã xác nhận.");
  }
};

export const verifyResetCode = async (
  email: string,
  code: string,
): Promise<void> => {
  // Xác thực mã OTP đặt lại mật khẩu qua API (dùng MSW khi BE chưa mở endpoint).
  try {
    await __request(OpenAPI, {
      method: "POST",
      url: "/api/Authenticate/verify-reset-code",
      body: { email: email.trim(), code: code.trim() },
      mediaType: "application/json",
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) {
      throw new ApiStatusError("Mã xác nhận không đúng.", 400);
    }
    return handleApiError(error, "Không thể xác thực mã xác nhận.");
  }
};

export const resetPassword = async (
  email: string,
  code: string,
  newPassword: string,
): Promise<void> => {
  // Đặt lại mật khẩu mới qua API (dùng MSW khi BE chưa mở endpoint).
  try {
    await __request(OpenAPI, {
      method: "POST",
      url: "/api/Authenticate/reset-password",
      body: {
        email: email.trim(),
        code: code.trim(),
        newPassword,
      },
      mediaType: "application/json",
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 400) {
      throw new ApiStatusError("Mã xác nhận không đúng.", 400);
    }
    return handleApiError(error, "Đặt lại mật khẩu thất bại.");
  }
};
