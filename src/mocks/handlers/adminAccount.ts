import { http, HttpResponse, delay } from "msw";
import {
  initialAdminAccounts,
  AdminAccountBackendDto,
} from "../data/adminAccount.mock";

let adminAccounts: AdminAccountBackendDto[] = [...initialAdminAccounts];

export const adminAccountHandlers = [
  // 1. Lấy danh sách tài khoản quản trị: GET /api/AdminAccount
  http.get("/api/AdminAccount", async () => {
    await delay(100);
    return HttpResponse.json(adminAccounts);
  }),

  // 2. Lấy chi tiết tài khoản theo username: GET /api/AdminAccount/byusername/:username
  http.get("/api/AdminAccount/byusername/:username", async ({ params }) => {
    await delay(100);
    const username = String(params.username).toLowerCase();
    const found = adminAccounts.find(
      (a) =>
        a.userName.toLowerCase() === username ||
        a.username.toLowerCase() === username,
    );
    if (!found) {
      return new HttpResponse("Không tìm thấy tài khoản quản trị", {
        status: 404,
      });
    }
    return HttpResponse.json(found);
  }),

  http.get("/api/AdminAccount/:username", async ({ params }) => {
    await delay(100);
    const username = String(params.username).toLowerCase();
    const found = adminAccounts.find(
      (a) =>
        a.userName.toLowerCase() === username ||
        a.username.toLowerCase() === username,
    );
    if (!found) {
      return new HttpResponse("Không tìm thấy tài khoản quản trị", {
        status: 404,
      });
    }
    return HttpResponse.json(found);
  }),

  // 3. Tạo mới tài khoản: POST /api/AdminAccount
  http.post("/api/AdminAccount", async ({ request }) => {
    await delay(100);
    let username = "";
    let fullName = "";
    let email = "";
    let phone = "";
    let roleId = 1;
    let isActive = true;
    let password = "Password123!";

    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      username = String(
        formData.get("UserName") || formData.get("username") || "",
      );
      fullName = String(
        formData.get("FullName") || formData.get("fullName") || "",
      );
      email = String(formData.get("Email") || formData.get("email") || "");
      phone = String(formData.get("Phone") || formData.get("phone") || "");
      roleId = Number(formData.get("RoleId") || formData.get("roleId") || 1);
      isActive = formData.get("IsActive") !== "false";
      password = String(
        formData.get("Password") || formData.get("password") || password,
      );
    } else {
      const body = (await request.json()) as any;
      username = body.userName || body.username || "";
      fullName = body.fullName || body.FullName || "";
      email = body.email || body.Email || "";
      phone = body.phone || body.Phone || "";
      roleId = Number(body.roleId || body.role || 1);
      isActive = body.isActive !== false;
      password = body.password || password;
    }

    username = username.trim();
    if (!username) {
      return new HttpResponse("Tên đăng nhập không được để trống", {
        status: 400,
      });
    }

    if (
      adminAccounts.some(
        (a) => a.userName.toLowerCase() === username.toLowerCase(),
      )
    ) {
      return new HttpResponse("Tên đăng nhập đã tồn tại", { status: 400 });
    }

    const newAccount: AdminAccountBackendDto = {
      userName: username,
      username,
      fullName: fullName.trim() || username,
      email: email.trim(),
      phone: phone.trim(),
      roleId,
      role: roleId,
      isActive,
      lastAccess: null,
      avatarUrl: null,
      password,
    };

    adminAccounts.push(newAccount);
    return HttpResponse.json(newAccount, { status: 200 });
  }),

  // 4. Cập nhật tài khoản quản trị: PUT /api/AdminAccount/:username
  http.put("/api/AdminAccount/:username", async ({ params, request }) => {
    await delay(100);
    const targetUsername = String(params.username).toLowerCase();
    const index = adminAccounts.findIndex(
      (a) =>
        a.userName.toLowerCase() === targetUsername ||
        a.username.toLowerCase() === targetUsername,
    );

    if (index === -1) {
      return new HttpResponse("Không tìm thấy tài khoản để cập nhật", {
        status: 404,
      });
    }

    let updates: any = {};
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      updates = {
        fullName: formData.get("FullName") || formData.get("fullName"),
        email: formData.get("Email") ?? formData.get("email"),
        phone: formData.get("Phone") || formData.get("phone"),
        roleId: formData.get("RoleId") || formData.get("roleId"),
        password: formData.get("Password") || formData.get("password"),
        isActive:
          formData.get("IsActive") !== null
            ? formData.get("IsActive") !== "false"
            : undefined,
      };
    } else {
      updates = await request.json();
    }

    const current = adminAccounts[index];
    const roleId = Number(updates.roleId || updates.role || current.roleId);

    adminAccounts[index] = {
      ...current,
      fullName: updates.fullName?.trim() || current.fullName,
      email:
        updates.email !== null && updates.email !== undefined
          ? String(updates.email).trim()
          : current.email,
      phone:
        updates.phone !== undefined ? String(updates.phone) : current.phone,
      roleId,
      role: roleId,
      isActive:
        updates.isActive !== undefined
          ? Boolean(updates.isActive)
          : current.isActive,
      avatarUrl:
        updates.avatarUrl !== undefined ? updates.avatarUrl : current.avatarUrl,
      password: updates.password ? String(updates.password) : current.password,
    };

    return HttpResponse.json(adminAccounts[index], { status: 200 });
  }),

  // 5. Xóa tài khoản quản trị: DELETE /api/AdminAccount/:username
  http.delete("/api/AdminAccount/:username", async ({ params }) => {
    await delay(100);
    const targetUsername = String(params.username).toLowerCase();
    const index = adminAccounts.findIndex(
      (a) =>
        a.userName.toLowerCase() === targetUsername ||
        a.username.toLowerCase() === targetUsername,
    );

    if (index === -1) {
      return new HttpResponse("Không tìm thấy tài khoản để xóa", {
        status: 404,
      });
    }

    adminAccounts.splice(index, 1);
    return HttpResponse.json(
      { success: true, message: "Deleted" },
      { status: 200 },
    );
  }),

  // 6. Đổi mật khẩu tài khoản: PATCH /api/AdminAccount/:username/password
  http.patch(
    "/api/AdminAccount/:username/password",
    async ({ params, request }) => {
      await delay(100);
      const targetUsername = String(params.username).toLowerCase();
      const found = adminAccounts.find(
        (a) =>
          a.userName.toLowerCase() === targetUsername ||
          a.username.toLowerCase() === targetUsername,
      );

      if (!found) {
        return new HttpResponse("Không tìm thấy tài khoản", { status: 404 });
      }

      const body = (await request.json()) as any;
      if (body.newPassword) {
        found.password = body.newPassword;
      }
      return HttpResponse.json(
        { success: true, message: "Mật khẩu đã được thay đổi" },
        { status: 200 },
      );
    },
  ),

  // 7. Reset 2FA bởi Admin khác có quyền: POST /api/2fa/admin-reset/:userName
  http.post("/api/2fa/admin-reset/:userName", async ({ params }) => {
    await delay(100);
    const targetUsername = String(params.userName).toLowerCase();
    const found = adminAccounts.find(
      (a) =>
        a.userName.toLowerCase() === targetUsername ||
        a.username.toLowerCase() === targetUsername,
    );

    if (!found) {
      return HttpResponse.json(
        { message: "Không tìm thấy tài khoản" },
        { status: 404 },
      );
    }

    (found as AdminAccountBackendDto & { twoFactorEnabled?: boolean }).twoFactorEnabled =
      false;

    return HttpResponse.json({
      userName: found.username,
      twoFactorEnabled: false,
      message: "Đã đặt lại xác thực 2 bước.",
    });
  }),
];
