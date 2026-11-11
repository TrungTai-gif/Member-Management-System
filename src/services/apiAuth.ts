
const authVerifyUrl = "";

// Gửi token hiện tại lên máy chủ để xác thực và lấy dữ liệu phiên đăng nhập.
const authApi = async (signal?: AbortSignal) => {
  const token = localStorage.getItem("accessToken");
  if (!token) {
    return null;
  }
  if (!authVerifyUrl) {
    return {};
  }
  const res = await fetch(authVerifyUrl, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });
  if (res.status === 401 || res.status === 403) {
    return null;
  }
  if (!res.ok) {
    throw new Error("Không thể kiểm tra phiên đăng nhập");
  }
  const text = await res.text();
  return text ? JSON.parse(text) : {};
};

export default authApi;
