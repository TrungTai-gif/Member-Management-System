import { ApiError, CancelablePromise } from "./generated";

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

// Đăng ký callback dùng chung để tự đăng xuất khi gặp 401 (hết hạn cookie giữa phiên).
export const setUnauthorizedHandler = (
  handler: UnauthorizedHandler | null,
): void => {
  unauthorizedHandler = handler;
};

// Kích hoạt callback 401 toàn cục (bỏ qua nếu chưa đăng ký).
export const notifyUnauthorized = (): void => {
  unauthorizedHandler?.();
};

// Lỗi HTTP kèm mã trạng thái để phân biệt 404 (không tìm thấy) và lỗi hệ thống khác
export class ApiStatusError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiStatusError";
    this.status = status;
  }
}

export const isNotFoundError = (error: unknown): boolean =>
  error instanceof ApiStatusError && error.status === 404;

export const isAbortError = (error: unknown): boolean =>
  Boolean(
    error &&
      typeof error === "object" &&
      "name" in error &&
      ((error as { name?: string }).name === "AbortError" ||
        (error as { name?: string }).name === "CancelError"),
  );

// Gắn tín hiệu AbortSignal vào CancelablePromise để hủy yêu cầu khi cần
export const withSignal = <T>(
  promise: CancelablePromise<T> | Promise<T>,
  signal?: AbortSignal,
): Promise<T> => {
  let handleAbort: (() => void) | undefined;
  const request = new Promise<T>((resolve, reject) => {
    promise.then(resolve, reject);
    if (!signal) return;

    handleAbort = () => {
      const abortError = new Error("The user aborted a request.");
      abortError.name = "AbortError";
      reject(abortError);
      if ("cancel" in promise && typeof promise.cancel === "function") {
        promise.cancel();
      }
    };
    if (signal.aborted) handleAbort();
    else signal.addEventListener("abort", handleAbort, { once: true });
  });

  return request
    .catch((error) => {
      if (isAbortError(error)) {
        const abortError = new Error("The user aborted a request.");
        abortError.name = "AbortError";
        throw abortError;
      }
      throw error;
    })
    .finally(() => {
      if (signal && handleAbort) signal.removeEventListener("abort", handleAbort);
    });
};

const MAX_REASON_LENGTH = 180;

// Rút gọn một dòng thông báo lỗi không kèm stack trace hoặc HTML.
const normalizeReasonText = (raw: string): string => {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith("<")) return "";

  if (/23505:\s*duplicate key/i.test(trimmed)) {
    if (/PK_Members|PK_.*Customers|PK_.*Partners/i.test(trimmed)) {
      return "Mã đăng nhập đã tồn tại trong hệ thống.";
    }
    if (/email/i.test(trimmed)) {
      return "Email đã tồn tại trong hệ thống.";
    }
    return "Dữ liệu bị trùng khóa duy nhất trong hệ thống.";
  }

  const tooLongMatch = trimmed.match(
    /22001:\s*value too long for type character varying\((\d+)\)/i,
  );
  if (tooLongMatch) {
    return `Dữ liệu vượt quá độ dài tối đa (${tooLongMatch[1]} ký tự).`;
  }

  const notNullMatch = trimmed.match(
    /23502:\s*null value in column "([^"]+)"/i,
  );
  if (notNullMatch) {
    return `Thiếu dữ liệu bắt buộc (${notNullMatch[1]}).`;
  }

  const fkMatch = trimmed.match(
    /23503:.*foreign key constraint "([^"]+)"/i,
  );
  if (fkMatch) {
    return `Dữ liệu tham chiếu không hợp lệ (${fkMatch[1]}).`;
  }

  // Với DeveloperExceptionPage của .NET, ưu tiên inner exception trước stack trace.
  const innerMatches = trimmed.match(
    /--->\s*[^\r\n:]+:\s*([^\r\n]+)/g,
  );
  let candidate = innerMatches?.length
    ? innerMatches[innerMatches.length - 1].replace(/^--->\s*/, "")
    : trimmed.split(/\r?\n\s*at\s+|\r?\nDETAIL:|\r?\nHEADERS\r?\n/i)[0];

  candidate = candidate
    .replace(/^(?:[\w.]+Exception(?:\s*\([^)]*\))?:\s*)+/i, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!candidate || /^An error occurred while saving the entity changes/i.test(candidate)) {
    return "";
  }

  // Dịch và ẩn thông tin nhạy cảm trong các thông báo nghiệp vụ phổ biến từ backend.
  if (/A customer or member with this login code already exists\.?/i.test(candidate)) {
    return "Mã đăng nhập đã tồn tại trong hệ thống.";
  }

  const contactEmailMatch = candidate.match(
    /Contact có email\s+(['"]?[^'"\s]+['"]?)\s+đã thuộc khách hàng\b/i,
  );
  if (contactEmailMatch) {
    return `Contact có email ${contactEmailMatch[1]} đã tồn tại.`;
  }

  const requiredFieldMatch = candidate.match(/^The\s+(.+?)\s+field is required\.?$/i);
  if (requiredFieldMatch) {
    return `Thiếu thông tin bắt buộc (${requiredFieldMatch[1]}).`;
  }

  if (/A possible object cycle was detected/i.test(candidate)) {
    return "Không thể xử lý phản hồi từ hệ thống.";
  }

  return candidate.length > MAX_REASON_LENGTH
    ? `${candidate.slice(0, MAX_REASON_LENGTH - 3)}...`
    : candidate;
};

// Trích xuất lý do lỗi ngắn gọn từ response body (JSON ProblemDetails hoặc text .NET 500).
export const extractReasonFromBody = (body: unknown): string => {
  if (!body) return "";
  if (typeof body === "string") {
    const trimmed = body.trim();
    if (!trimmed || trimmed.startsWith("<")) return "";
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return extractReasonFromBody(JSON.parse(trimmed));
      } catch {
        return normalizeReasonText(trimmed);
      }
    }
    return normalizeReasonText(trimmed);
  }
  if (typeof body === "object") {
    const obj = body as Record<string, unknown>;
    if (obj.errors && typeof obj.errors === "object") {
      for (const value of Object.values(obj.errors as Record<string, unknown>).flat()) {
        const reason = typeof value === "string" ? normalizeReasonText(value) : "";
        if (reason) return reason;
      }
    }
    const lowerObj: Record<string, unknown> = {};
    for (const key of Object.keys(obj)) {
      lowerObj[key.toLowerCase()] = obj[key];
    }
    for (const key of ["detail", "message", "msg", "error", "title"]) {
      const value = obj[key] ?? lowerObj[key];
      if (
        typeof value === "string" &&
        value.trim() &&
        !/^One or more validation errors occurred\.?$/i.test(value.trim())
      ) {
        const reason = normalizeReasonText(value);
        if (reason) return reason;
      }
    }
  }
  return "";
};

export const extractApiErrorReason = (error: unknown): string => {
  if (error instanceof ApiError) {
    return extractReasonFromBody(error.body);
  }
  if (error instanceof ApiStatusError) {
    return normalizeReasonText(error.message);
  }
  if (error instanceof Error && error.message) {
    return normalizeReasonText(error.message);
  }
  return "";
};

// Hiển thị toast lỗi gọn: title là thao tác thất bại, message chỉ nêu nguyên nhân.
export const showApiErrorToast = (
  toastFn: (message: string, title?: string) => void,
  error: unknown,
  title: string,
  fallbackDetail = "Vui lòng kiểm tra lại thông tin và thử lại.",
): void => {
  let detail = extractApiErrorReason(error);
  const prefix = `${title}:`;
  if (detail.startsWith(prefix)) {
    detail = normalizeReasonText(detail.slice(prefix.length));
  }
  toastFn(!detail || detail === title ? fallbackDetail : detail, title);
};

// Chuẩn hóa lỗi API giữa ApiError và các lỗi hệ thống khác
export const handleApiError = (
  error: unknown,
  fallbackMessage: string,
): never => {
  if (
    error &&
    typeof error === "object" &&
    ("name" in error || "message" in error)
  ) {
    const err = error as { name?: string; message?: string };
    if (err.name === "AbortError" || err.name === "CancelError") {
      const abortError = new Error("The user aborted a request.");
      abortError.name = "AbortError";
      throw abortError;
    }
    if (err instanceof TypeError) {
      throw error;
    }
  }
  if (error instanceof ApiStatusError) {
    throw error;
  }
  if (error instanceof ApiError) {
    if (error.status === 401) {
      notifyUnauthorized();
    }
    const reason = extractReasonFromBody(error.body);
    throw new ApiStatusError(
      reason ? `${fallbackMessage}: ${reason}` : fallbackMessage,
      error.status,
    );
  }
  if (error instanceof Error) {
    throw error;
  }
  throw new Error(fallbackMessage);
};

