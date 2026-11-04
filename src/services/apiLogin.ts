const loginApi = async (userEmail: string , password : string) => {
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
  const data = await res.json();
  // console.log(data);
  localStorage.setItem("accessToken", data.message);
  return data.message;
};

export default loginApi;
