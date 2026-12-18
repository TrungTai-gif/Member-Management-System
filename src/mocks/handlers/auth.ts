import { http, HttpResponse, delay } from "msw";
import {
  initialAdminAccounts,
  type AdminAccountBackendDto,
} from "../data/adminAccount.mock";
import { initialRoles } from "../data/role.mock";
import { initialEnterprises } from "../data/enterprise.mock";
import { initialIndividuals } from "../data/individual.mock";
import { initialCommittees } from "../data/committee.mock";

const authAccounts: AdminAccountBackendDto[] = initialAdminAccounts.map(
  (account) => ({ ...account }),
);

const MOCK_RESET_CODE = "123456";

const COOKIE_NAME = "alta_access_token";

const getCookieValue = (request: Request, name: string): string => {
  const cookieHeader = request.headers.get("cookie") || "";
  const match = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : "";
};

const getAccountFromRequest = (
  request: Request,
): AdminAccountBackendDto | null => {
  const cookieToken = getCookieValue(request, COOKIE_NAME);
  const authHeader = request.headers.get("authorization") || "";
  const bearerToken = authHeader.replace(/^Bearer\s+/i, "").trim();
  const token = cookieToken || bearerToken;
  if (!token || token === "invalid") {
    return null;
  }
  const match = token.match(/^mock-jwt-token::([^:]+)::/);
  if (match) {
    const username = decodeURIComponent(match[1]).toLowerCase();
    return (
      authAccounts.find((a) => a.userName.toLowerCase() === username) ?? null
    );
  }
  return authAccounts[0] ?? null;
};

export const authHandlers = [
  // 1. Đăng nhập trang quản trị: POST /api/Authenticate (cấp token qua HttpOnly Cookie)
  http.post("/api/Authenticate", async ({ request }) => {
    await delay(100);
    const body = (await request.json()) as any;
    const userEmail = (body.userEmail || body.userName || body.email || "")
      .trim()
      .toLowerCase();
    const password = body.password || "";

    const foundAccount = authAccounts.find(
      (a) =>
        a.userName.toLowerCase() === userEmail &&
        (!password ||
          a.password === password ||
          password === "abc123!" ||
          password === "Password123!"),
    );

    if (!foundAccount) {
      return HttpResponse.json(
        {
          token: "",
          fullName: null,
          permisions: null,
          message: "Sai tên đăng nhập hoặc mật khẩu",
        },
        { status: 401 },
      );
    }

    if (foundAccount.isActive === false) {
      return HttpResponse.json(
        {
          token: "",
          fullName: null,
          permisions: null,
          message: "Tài khoản đã bị vô hiệu hóa",
        },
        { status: 401 },
      );
    }

    const role = initialRoles.find((r) => r.id === foundAccount.roleId);
    const permisions = role ? role.permisions : ["1.1", "2.1", "3.1"];

    const mockToken = `mock-jwt-token::${encodeURIComponent(foundAccount.userName)}::${Date.now()}`;
    const maxAgePart = body.remember ? "; Max-Age=604800" : "";

    return HttpResponse.json(
      {
        token: "",
        fullName: foundAccount.fullName,
        permisions,
        roleId: foundAccount.roleId,
        roleName: role?.name ?? "Admin",
        avatarUrl: foundAccount.avatarUrl,
        username: foundAccount.userName,
        canCheckIn: foundAccount.roleId === 3,
      },
      {
        headers: {
          "Set-Cookie": `${COOKIE_NAME}=${encodeURIComponent(mockToken)}; HttpOnly; Path=/; SameSite=Lax${maxAgePart}`,
        },
      },
    );
  }),

  // 1b. Đăng xuất và xóa HttpOnly Cookie: POST /api/Authenticate/logout
  http.post("/api/Authenticate/logout", async () => {
    await delay(50);
    return HttpResponse.json(
      { success: true },
      {
        headers: {
          "Set-Cookie": `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0`,
        },
      },
    );
  }),

  // 2. Xác thực token hiện tại: GET /api/Authenticate/verify
  http.get("/api/Authenticate/verify", async ({ request }) => {
    await delay(50);
    const account = getAccountFromRequest(request);
    if (!account) {
      return HttpResponse.json(
        { valid: false, message: "Phiên đăng nhập không hợp lệ" },
        { status: 401 },
      );
    }
    const role = initialRoles.find((r) => r.id === account.roleId);
    return HttpResponse.json({
      valid: true,
      username: account.userName,
      fullName: account.fullName,
      phone: account.phone,
      roleId: account.roleId,
      roleName: role?.name ?? "Admin",
      avatarUrl: account.avatarUrl,
      canCheckIn: account.roleId === 3,
      permisions: role ? role.permisions : initialRoles[2].permisions,
    });
  }),

  // 3. Lấy thông tin hồ sơ người dùng đang đăng nhập: GET /api/Authenticate/me
  http.get("/api/Authenticate/me", async ({ request }) => {
    await delay(80);
    const account = getAccountFromRequest(request);
    if (!account) {
      return new HttpResponse("Chưa đăng nhập", { status: 401 });
    }
    const role = initialRoles.find((r) => r.id === account.roleId);
    return HttpResponse.json({
      username: account.userName,
      fullName: account.fullName,
      email: account.userName,
      phone: account.phone,
      roleId: account.roleId,
      roleName: role?.name ?? "Admin",
      avatarUrl: account.avatarUrl,
    });
  }),

  // 4. Cập nhật hồ sơ & mật khẩu người dùng đang đăng nhập: PUT /api/Authenticate/me
  http.put("/api/Authenticate/me", async ({ request }) => {
    await delay(100);
    const account = getAccountFromRequest(request);
    if (!account) {
      return new HttpResponse("Chưa đăng nhập", { status: 401 });
    }

    const contentType = request.headers.get("content-type") || "";
    let fullName = account.fullName;
    let phone = account.phone;
    let newPassword = "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      fullName = String(formData.get("FullName") || fullName).trim();
      phone = String(formData.get("Phone") ?? phone).trim();
      newPassword = String(formData.get("NewPassword") || "");
    } else {
      const body = (await request.json()) as any;
      fullName = String(body.fullName || fullName).trim();
      phone = String(body.phone ?? phone).trim();
      newPassword = String(body.newPassword || "");
    }

    account.fullName = fullName;
    account.phone = phone;
    if (newPassword) {
      account.password = newPassword;
    }

    const role = initialRoles.find((r) => r.id === account.roleId);
    return HttpResponse.json({
      username: account.userName,
      fullName: account.fullName,
      email: account.userName,
      phone: account.phone,
      roleId: account.roleId,
      roleName: role?.name ?? "Admin",
      avatarUrl: account.avatarUrl,
    });
  }),

  // 5. Gửi mã OTP đặt lại mật khẩu: POST /api/Authenticate/forgot-password
  http.post("/api/Authenticate/forgot-password", async ({ request }) => {
    await delay(100);
    const body = (await request.json()) as { email?: string };
    const email = (body.email || "").trim().toLowerCase();
    const exists = authAccounts.some((a) => a.userName.toLowerCase() === email);
    if (!exists) {
      return HttpResponse.json(
        { message: "Email không tồn tại trong hệ thống." },
        { status: 404 },
      );
    }
    return HttpResponse.json({
      success: true,
      message: "Đã gửi mã xác nhận qua email.",
    });
  }),

  // 6. Xác thực mã OTP đặt lại mật khẩu: POST /api/Authenticate/verify-reset-code
  http.post("/api/Authenticate/verify-reset-code", async ({ request }) => {
    await delay(100);
    const body = (await request.json()) as { email?: string; code?: string };
    if ((body.code || "").trim() !== MOCK_RESET_CODE) {
      return HttpResponse.json(
        { message: "Mã xác nhận không đúng." },
        { status: 400 },
      );
    }
    return HttpResponse.json({ valid: true });
  }),

  // 7. Đặt lại mật khẩu mới: POST /api/Authenticate/reset-password
  http.post("/api/Authenticate/reset-password", async ({ request }) => {
    await delay(100);
    const body = (await request.json()) as {
      email?: string;
      code?: string;
      newPassword?: string;
    };
    if ((body.code || "").trim() !== MOCK_RESET_CODE) {
      return HttpResponse.json(
        { message: "Mã xác nhận không đúng." },
        { status: 400 },
      );
    }
    const email = (body.email || "").trim().toLowerCase();
    const account = authAccounts.find(
      (a) => a.userName.toLowerCase() === email,
    );
    if (account && body.newPassword) {
      account.password = body.newPassword;
    }
    return HttpResponse.json({
      success: true,
      message: "Đặt lại mật khẩu thành công.",
    });
  }),

  // 8. Xem hồ sơ tài khoản / hội viên: GET /api/Authenticate/profile/:loginCode
  http.get("/api/Authenticate/profile/:loginCode", async ({ params }) => {
    await delay(100);
    const code = String(params.loginCode);
    const found = authAccounts.find(
      (a) => a.userName.toLowerCase() === code.toLowerCase(),
    );
    if (found) return HttpResponse.json(found);

    // Dùng cùng dữ liệu hội viên với Search để lấy mã khi thêm tài trợ.
    const member = [
      ...initialEnterprises,
      ...initialIndividuals,
      ...initialCommittees,
    ].find((item) => item.loginCode?.toLowerCase() === code.toLowerCase());
    if (member) {
      const fullName =
        "nameVi" in member
          ? member.nameVi
          : "fullName" in member
            ? member.fullName
            : "";
      return HttpResponse.json({
        memberCode: member.loginCode,
        fullName,
        email: member.email,
      });
    }
    return new HttpResponse("Không tìm thấy thông tin hồ sơ", { status: 404 });
  }),

  // 9. Trạng thái 2FA cho hồ sơ cá nhân: GET /api/2fa/status
  http.get("/api/2fa/status", () =>
    HttpResponse.json({
      twoFactorEnabled: false,
      hasEmail: true,
      lastAccess: null,
    }),
  ),

  // 10. Quên mật khẩu Admin 4 bước: forgot-password -> verify-otp -> (verify-2fa) -> reset-password
  http.post("/api/Authenticate/admin/forgot-password", async ({ request }) => {
    await delay(50);
    const body = (await request.json()) as { userNameOrEmail?: string };
    const key = (body.userNameOrEmail || "").trim().toLowerCase();
    const account = authAccounts.find((a) => a.userName.toLowerCase() === key);
    if (!account) {
      return HttpResponse.json(
        { message: "Email hoặc tài khoản không tồn tại trong hệ thống." },
        { status: 404 },
      );
    }
    return HttpResponse.json({
      message: "Đã gửi mã OTP qua email.",
      requiresTwoFactor: false,
      maskedEmail: account.userName,
      expiresInMinutes: 10,
    });
  }),

  http.post("/api/Authenticate/admin/verify-otp", async ({ request }) => {
    await delay(50);
    const body = (await request.json()) as { userNameOrEmail?: string; otp?: string };
    if ((body.otp || "").trim() !== MOCK_RESET_CODE) {
      return HttpResponse.json(
        { valid: false, requiresTwoFactor: false, resetToken: null, message: "Mã OTP không đúng hoặc đã hết hạn." },
        { status: 400 },
      );
    }
    return HttpResponse.json({
      valid: true,
      requiresTwoFactor: false,
      resetToken: "mock-reset-token",
      message: "Xác thực OTP thành công.",
    });
  }),

  http.post("/api/Authenticate/admin/verify-2fa", async ({ request }) => {
    await delay(50);
    const body = (await request.json()) as { totpCode?: string; resetToken?: string };
    if ((body.totpCode || "").trim() !== MOCK_RESET_CODE) {
      return HttpResponse.json(
        { valid: false, resetToken: null, message: "Mã xác thực Authenticator không đúng." },
        { status: 401 },
      );
    }
    return HttpResponse.json({
      valid: true,
      resetToken: body.resetToken || "mock-reset-token-2fa",
      message: "Xác thực 2FA thành công.",
    });
  }),

  http.post("/api/Authenticate/admin/reset-password", async ({ request }) => {
    await delay(50);
    const body = (await request.json()) as {
      userNameOrEmail?: string;
      otp?: string;
      resetToken?: string;
      newPassword?: string;
    };
    const key = (body.userNameOrEmail || "").trim().toLowerCase();
    const account = authAccounts.find((a) => a.userName.toLowerCase() === key);
    if (account && body.newPassword) {
      account.password = body.newPassword;
    }
    return HttpResponse.json({
      succeeded: true,
      message: "Đặt lại mật khẩu thành công.",
    });
  }),
];
