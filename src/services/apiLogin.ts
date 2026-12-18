import { LoginApiResponse } from "../types/auth";
import { ApiError, AuthenticateService } from "./generated";
import {
  ApiStatusError,
  extractReasonFromBody,
  handleApiError,
} from "./apiHelper";

const AUTH_CREDENTIAL_STATUSES = new Set([400, 401]);
const CREDENTIAL_REASON_RE =
  /mật khẩu|tên đăng nhập|không tồn tại|không chính xác|sai thông tin|tài khoản|password|username|user.*not found|invalid.*credential|unauthorized/i;

const loginApi = async (
  userEmail: string,
  password: string,
): Promise<LoginApiResponse | null> => {
  // Đăng nhập hệ thống qua AuthenticateService (BE cấp JWT qua HttpOnly Cookie); phân biệt sai thông tin và lỗi kết nối/5xx.
  try {
    const trimmedEmail = userEmail.trim();
    const data = await AuthenticateService.postApiAuthenticate({
      userEmail: trimmedEmail,
      password,
    });
    if (
      data &&
      typeof data === "object" &&
      !Array.isArray(data) &&
      data.requiresTwoFactor === true &&
      typeof data.tempToken === "string" &&
      data.tempToken.trim() !== ""
    ) {
      return {
        requiresTwoFactor: true,
        tempToken: data.tempToken,
        fullName: "",
        username: trimmedEmail,
        permisions: [],
      };
    }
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
      ...(data.lastAccess !== undefined ? { lastAccess: data.lastAccess } : {}),
      ...(typeof data.canCheckIn === "boolean"
        ? { canCheckIn: data.canCheckIn }
        : {}),
      permisions: Array.isArray(data.permisions) ? data.permisions : [],
    };
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.status === 403) {
        const forbiddenReason = extractReasonFromBody(error.body);
        throw new ApiStatusError(
          forbiddenReason ||
            "Tài khoản đang ngưng hoạt động, vui lòng liên hệ quản trị viên.",
          403,
        );
      }
      if (AUTH_CREDENTIAL_STATUSES.has(error.status)) {
        throw new ApiStatusError(
          "Email hoặc mật khẩu không chính xác.",
          error.status,
        );
      }
      const reason = extractReasonFromBody(error.body);
      if (reason && CREDENTIAL_REASON_RE.test(reason)) {
        throw new ApiStatusError("Email hoặc mật khẩu không chính xác.", 401);
      }
    }
    return handleApiError(error, "Đăng nhập thất bại.");
  }
};

export default loginApi;
