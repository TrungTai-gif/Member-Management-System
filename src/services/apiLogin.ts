import { LoginApiResponse } from "../types/auth";
import { ApiError, AuthenticateService } from "./generated";
import { ApiStatusError, handleApiError } from "./apiHelper";

const loginApi = async (
  userEmail: string,
  password: string,
): Promise<LoginApiResponse | null> => {
  // Đăng nhập hệ thống qua AuthenticateService (BE cấp JWT qua HttpOnly Cookie); phân biệt sai thông tin (401/400) và lỗi kết nối/5xx.
  try {
    const trimmedEmail = userEmail.trim();
    const data = await AuthenticateService.postApiAuthenticate({
      userEmail: trimmedEmail,
      password,
    });
    if (
      !data ||
      typeof data !== "object" ||
      Array.isArray(data) ||
      typeof data.fullName !== "string" ||
      !data.fullName.trim() ||
      (data.permisions != null &&
        (!Array.isArray(data.permisions) ||
          data.permisions.some(
            (permission: unknown) => typeof permission !== "string",
          )))
    ) {
      return null;
    }
    const resolvedAvatar = data.avatarUrl;
    return {
      token: typeof data.token === "string" ? data.token : "",
      fullName: data.fullName,
      username: data.username || trimmedEmail,
      ...(data.roleName !== undefined ? { roleName: data.roleName } : {}),
      ...(resolvedAvatar !== undefined ? { avatar: resolvedAvatar } : {}),
      permisions: Array.isArray(data.permisions) ? data.permisions : [],
    };
  } catch (error) {
    if (
      error instanceof ApiError &&
      (error.status === 401 || error.status === 400)
    ) {
      throw new ApiStatusError(
        "Email hoặc mật khẩu không chính xác.",
        error.status,
      );
    }
    return handleApiError(error, "Đăng nhập thất bại.");
  }
};

export default loginApi;
