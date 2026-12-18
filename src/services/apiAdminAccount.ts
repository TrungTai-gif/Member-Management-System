import { toast } from "../utils/toast";
import { handleApiError, showApiErrorToast, withSignal } from "./apiHelper";
import { AdminAccountService, type AdminEmailCheckResult } from "./generated";

export type AdminAccountResponse = {
  username: string;
  fullName: string;
  email: string;
  phone: string;
  role: number | null;
  isActive: boolean;
  twoFactorEnabled?: boolean;
  lastAccess: string | null;
  avatar: string | null;
};

export type CreateAdminAccountPayload = {
  username: string;
  password: string;
  fullName: string;
  email?: string;
  phone: string;
  roleId: number;
  isActive: boolean;
  avatarImage?: File;
};

export type UpdateAdminAccountPayload = {
  fullName: string;
  email?: string;
  phone: string;
  roleId: number;
  isActive: boolean;
  password?: string;
  avatarImage?: File;
};

export interface GetListAdminAccountProps {
  signal?: AbortSignal;
}

const mapAdminAccountDto = (account: any): AdminAccountResponse => ({
  username: account?.username ?? account?.userName ?? "",
  fullName: account?.fullName ?? "",
  email: account?.email ?? "",
  phone: account?.phone ?? "",
  role: account?.role ?? account?.roleId ?? null,
  isActive: Boolean(account?.isActive),
  ...(account?.twoFactorEnabled !== undefined
    ? { twoFactorEnabled: Boolean(account.twoFactorEnabled) }
    : {}),
  lastAccess: account?.lastAccess ?? null,
  avatar: account?.avatarUrl ?? null,
});

export const checkAdminEmail = async (
  email: string,
  excludeUserName?: string,
  signal?: AbortSignal,
): Promise<AdminEmailCheckResult> => {
  try {
    return await withSignal(
      AdminAccountService.getApiAdminAccountCheckEmail(
        email.trim(),
        excludeUserName?.trim() || undefined,
      ),
      signal,
    );
  } catch (error) {
    return handleApiError(error, "Không thể kiểm tra email quản trị.");
  }
};

export const getListAdminAccount = async ({
  signal,
}: GetListAdminAccountProps = {}): Promise<AdminAccountResponse[]> => {
  // Lấy danh sách tài khoản quản trị qua AdminAccountService
  try {
    const promise = AdminAccountService.getApiAdminAccount();
    const data = await withSignal(promise, signal);
    return Array.isArray(data) ? data.map(mapAdminAccountDto) : [];
  } catch (error) {
    return handleApiError(
      error,
      "Lấy danh sách tài khoản quản trị thất bại.",
    );
  }
};

export const getAdminAccountByUsername = async (
  username: string,
  signal?: AbortSignal,
): Promise<AdminAccountResponse> => {
  // Lấy chi tiết tài khoản quản trị theo username qua AdminAccountService
  try {
    const data = (await withSignal(
      AdminAccountService.getApiAdminAccountByusername(username),
      signal,
    )) as any;
    if (!data || typeof data !== "object" || !(data.username || data.userName)) {
      throw new Error("Không tìm thấy tài khoản quản trị");
    }
    return mapAdminAccountDto(data);
  } catch (error) {
    return handleApiError(error, "Không tìm thấy tài khoản quản trị");
  }
};

export const addAdminAccount = async (
  account: CreateAdminAccountPayload,
): Promise<AdminAccountResponse> => {
  // Thêm mới tài khoản quản trị kèm ảnh đại diện qua AdminAccountService
  const payload = {
    UserName: account.username,
    Password: account.password,
    FullName: account.fullName,
    ...(account.email !== undefined ? { Email: account.email } : {}),
    Phone: account.phone,
    RoleId: Number(account.roleId),
    IsActive: Boolean(account.isActive),
    ...(account.avatarImage ? { AvatarImage: account.avatarImage } : {}),
  };
  try {
    const result = (await AdminAccountService.postApiAdminAccount(payload)) as any;
    if (result?.username === null) {
      const duplicateErr = new Error("Tài khoản đã tồn tại.");
      toast.error(duplicateErr.message);
      throw duplicateErr;
    }
    if (!result || !(result.username || result.userName)) {
      throw new Error("Không thể xác nhận tài khoản đã được lưu.");
    }
    toast.success("Thêm tài khoản thành công");
    return mapAdminAccountDto(result);
  } catch (error: any) {
    if (!error?.message?.includes("tồn tại")) {
      showApiErrorToast(toast.error, error, "Không thể thêm tài khoản.");
    }
    return handleApiError(error, "Không thể thêm tài khoản.");
  }
};

export const updateAdminAccount = async (
  username: string,
  account: UpdateAdminAccountPayload,
): Promise<AdminAccountResponse> => {
  // Cập nhật tài khoản quản trị theo username qua AdminAccountService
  const formData: Record<string, unknown> = {
    UserName: username,
    FullName: account.fullName,
    ...(account.email !== undefined ? { Email: account.email } : {}),
    Phone: account.phone,
    RoleId: Number(account.roleId),
    IsActive: Boolean(account.isActive),
  };
  if (account.password) {
    formData.Password = account.password;
  }
  if (account.avatarImage) {
    formData.AvatarImage = account.avatarImage;
  }

  try {
    const result = (await AdminAccountService.putApiAdminAccount(
      username,
      formData as any,
    )) as any;
    if (result === false) throw new Error("Không thể cập nhật tài khoản.");
    const hasProfile = Boolean(result?.username || result?.userName);
    const needsAvatarRefresh = Boolean(
      account.avatarImage && !result?.avatarUrl,
    );
    const saved =
      hasProfile && !needsAvatarRefresh
        ? result
        : await getAdminAccountByUsername(username);
    toast.success("Cập nhật thông tin tài khoản thành công!");
    return mapAdminAccountDto(saved);
  } catch (error) {
    showApiErrorToast(
      toast.error,
      error,
      "Cập nhật thông tin tài khoản thất bại.",
    );
    return handleApiError(error, "Cập nhật thông tin tài khoản thất bại.");
  }
};

export const deleteAdminAccount = async (
  username: string,
): Promise<boolean> => {
  // Xóa tài khoản quản trị theo username qua AdminAccountService
  try {
    const deleted = await AdminAccountService.deleteApiAdminAccount(username);
    if ((deleted as unknown) === false || String(deleted) === "false") {
      throw new Error("Không thể xóa tài khoản.");
    }
    toast.success(`Đã xóa tài khoản "${username}" thành công!`);
    return true;
  } catch (error) {
    showApiErrorToast(toast.error, error, "Xóa tài khoản thất bại.");
    return handleApiError(error, "Xóa tài khoản thất bại.");
  }
};
