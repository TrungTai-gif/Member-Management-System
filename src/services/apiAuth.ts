
const authApi = async () => {
  const token = localStorage.getItem("accessToken");
  if (!token) {
    return null;
  }
  const res = await fetch("/Authorization", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  if (res.status === 404) {
    throw new Response("Không tìm thấy api", {
      status: 404,
      statusText: "Not Found",
    });
  }
  if (res.status === 401) {
    localStorage.removeItem("accessToken");
    return null;
  }
  if (res.status === 403) {
    throw new Response("Bạn không có quyền truy cập", {
      status: 403,
      statusText: "Forbidden",
    });
  }
  if (!res.ok) {
    throw new Error("Không thể kiểm tra phiên đăng nhập");
  }
  return res.json();
};

export default authApi;
