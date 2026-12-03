const NETWORK_ERROR_REGEX = /failed to fetch|networkerror|load failed/i;

// Chuẩn hóa thông báo lỗi hiển thị trên UI, chuyển lỗi mạng (Failed to fetch) sang fallback tiếng Việt.
export const getErrorMessage = (error: unknown, fallback: string): string => {
  const isNetworkError =
    error instanceof TypeError ||
    (error instanceof Error && NETWORK_ERROR_REGEX.test(error.message));
  if (!isNetworkError && error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return fallback;
};
