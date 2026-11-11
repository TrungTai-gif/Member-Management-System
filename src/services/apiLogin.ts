import { LoginApiResponse } from "../types/auth";

const loginApi = async (userEmail: string, password: string) => {
  const res = await fetch(`/api/Authenticate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      userEmail,
      password,
    }),
  });
  if (!res.ok) {
    return null;
  }
  const data: LoginApiResponse = await res.json();
  // console.log(data);
  if (data?.token) {
    localStorage.setItem("accessToken", data.token);
  }
  return data;
};

export default loginApi;
