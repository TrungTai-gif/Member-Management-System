import {
  addAdminAccount,
  deleteAdminAccount,
  getAdminAccountByUsername,
  getListAdminAccount,
  updateAdminAccount,
} from "../apiAdminAccount";
import { deleteRole, getRole, getRoleById, postRole, putRole } from "../apiRole";
import { OpenAPI } from "../generated";
import { createMockResponse } from "../../utils/testHelpers";
import { toast } from "../../utils/toast";
import {
  validateAdminAccount,
  validateAdminAccountField,
} from "../../utils/validate/validateAdminAccount";

jest.mock("../../utils/toast", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

describe("Quản lý người dùng - API & Validation", () => {
  const originalFetch = global.fetch;
  const originalBase = OpenAPI.BASE;

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    OpenAPI.BASE = originalBase;
    sessionStorage.clear();
    jest.restoreAllMocks();
  });

  describe("validateAdminAccount (tách riêng Tên đăng nhập loginCode & Email)", () => {
    test("cho phép username dạng loginCode và bắt buộc nhập đúng định dạng email riêng", () => {
      const emptyErrors = validateAdminAccount(
        {
          username: "",
          fullName: "Nguyễn Văn A",
          email: "",
          phone: "0901234567",
          password: "Password123!",
          confirmPassword: "Password123!",
          roleId: "1",
          status: "active",
        },
        true,
      );
      expect(emptyErrors.username).toBe("Vui lòng nhập tên đăng nhập.");
      expect(emptyErrors.email).toBe("Vui lòng nhập email người dùng.");

      const invalidEmail = validateAdminAccountField(
        "email",
        "khong-phai-email",
        {
          username: "AD001",
          fullName: "",
          email: "khong-phai-email",
          phone: "",
          password: "",
          confirmPassword: "",
          roleId: "",
          status: "",
        },
        true,
      );
      expect(invalidEmail).toBeTruthy();

      const validErrors = validateAdminAccount(
        {
          username: "AD001",
          fullName: "Nguyễn Văn A",
          email: "admin@hca.org.vn",
          phone: "0901234567",
          password: "Password123!",
          confirmPassword: "Password123!",
          roleId: "1",
          status: "active",
        },
        true,
      );
      expect(validErrors).toEqual({});
    });
  });

  describe("apiAdminAccount", () => {
    const payload = { username: "QA001", password: "Password123!", fullName: "Nguyễn An", email: "qa@hca.org.vn", phone: "0903123456", roleId: 1, isActive: false };
    const account = { username: "QA001", fullName: "Nguyễn An", email: "qa@hca.org.vn", phone: "0903123456", role: 1, isActive: false, lastAccess: null, avatar: null };

    test("chi tiết gọi GET /api/AdminAccount/byusername/:username", async () => {
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: account }));
      global.fetch = fetchMock;
      await expect(getAdminAccountByUsername("QA/001")).resolves.toEqual(account);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock.mock.calls[0][0]).toBe("/api/AdminAccount/byusername/QA%2F001");
    });

    test("chi tiết không tìm thấy hoặc response rỗng báo lỗi", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: null }));
      await expect(getAdminAccountByUsername("MISSING")).rejects.toThrow(/Không tìm thấy/);
    });

    test("GET hỗ trợ alias userName/roleId và giữ isActive false", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: [{ userName: "QA001", roleId: 1, isActive: false }] }));
      await expect(getListAdminAccount()).resolves.toMatchObject([{ username: "QA001", role: 1, isActive: false }]);
    });

    test.each([null, {}, false])("POST response thiếu tài khoản %j không được báo thành công", async (body) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(addAdminAccount(payload)).rejects.toThrow();
      expect(toast.success).not.toHaveBeenCalled();
      expect(toast.error).toHaveBeenCalledTimes(1);
    });

    test("POST gửi đúng multipart, không biến isActive false thành true", async () => {
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: account }));
      global.fetch = fetchMock;
      await expect(addAdminAccount(payload)).resolves.toEqual(account);
      const body = fetchMock.mock.calls[0][1].body as FormData;
      expect(fetchMock.mock.calls[0][0]).toBe("/api/AdminAccount");
      expect(body.get("UserName")).toBe("QA001");
      expect(body.get("Password")).toBe("Password123!");
      expect(body.get("Email")).toBe("qa@hca.org.vn");
      expect(body.get("RoleId")).toBe("1");
      expect(body.get("IsActive")).toBe("false");
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    test("PUT bỏ password trống và không gửi Avatar hay AvatarUrl khi không đổi ảnh", async () => {
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: account }));
      global.fetch = fetchMock;
      await updateAdminAccount("QA/001", { ...payload, password: "" });
      const body = fetchMock.mock.calls[0][1].body as FormData;
      expect(fetchMock.mock.calls[0][0]).toBe("/api/AdminAccount/QA%2F001");
      expect(body.has("Password")).toBe(false);
      expect(body.has("Avatar")).toBe(false);
      expect(body.has("AvatarUrl")).toBe(false);
      expect(body.has("AvatarImage")).toBe(false);
      expect(body.get("IsActive")).toBe("false");
    });

    test("PUT chỉ đọc avatarUrl khi response có trường avatarUrl, không fallback sang avatar thô", async () => {
      const avatarDataUrl = "data:image/png;base64,iVBORw0KGgo=";
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({ body: { ...account, avatar: "iVBORw0KGgo=", avatarUrl: avatarDataUrl } }),
      );
      const updated = await updateAdminAccount("QA001", payload);
      expect(updated.avatar).toBe(avatarDataUrl);
    });

    test("PUT false phải reject trước khi phát Toast thành công", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(updateAdminAccount("QA001", payload)).rejects.toThrow();
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("PUT 204 giữ username, dữ liệu đã lưu và trạng thái active, không tạo hồ sơ rỗng", async () => {
      const fetchMock = jest.fn()
        .mockResolvedValueOnce(createMockResponse({ status: 204 }))
        .mockResolvedValueOnce(createMockResponse({ body: { ...account, fullName: "Tên mới", phone: "0903987654", role: 2, isActive: true } }));
      global.fetch = fetchMock;
      await expect(updateAdminAccount("QA001", {
        fullName: "Tên mới", phone: "0903987654", roleId: 2, isActive: true,
      })).resolves.toMatchObject({
        username: "QA001", fullName: "Tên mới", phone: "0903987654", role: 2, isActive: true,
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock.mock.calls[1][0]).toBe("/api/AdminAccount/byusername/QA001");
    });

    test("PUT 204 hiển thị dữ liệu GET xác nhận, không tự coi input là dữ liệu đã lưu", async () => {
      global.fetch = jest.fn()
        .mockResolvedValueOnce(createMockResponse({ status: 204 }))
        .mockResolvedValueOnce(createMockResponse({ body: { ...account, fullName: "Tên từ backend" } }));
      await expect(updateAdminAccount("QA001", payload)).resolves.toMatchObject({ fullName: "Tên từ backend" });
    });

    test("PUT 204 nhưng GET lại lỗi không được phát Toast thành công", async () => {
      global.fetch = jest.fn()
        .mockResolvedValueOnce(createMockResponse({ status: 204 }))
        .mockResolvedValueOnce(createMockResponse({ status: 500 }));
      await expect(updateAdminAccount("QA001", payload)).rejects.toMatchObject({ status: 500 });
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("POST ảnh đại diện là file nhị phân, không phải chuỗi JSON", async () => {
      const file = new File(["png"], "avatar.png", { type: "image/png" });
      // Bổ sung API Blob mà JSDOM còn thiếu, giữ nguyên File thật của fixture.
      Object.assign(file, { stream: () => new ReadableStream(), arrayBuffer: async () => new TextEncoder().encode("png").buffer });
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: account }));
      global.fetch = fetchMock;
      await addAdminAccount({ ...payload, avatarImage: file });
      const body = fetchMock.mock.calls[0][1].body as FormData;
      expect(body.get("AvatarImage")).toBeInstanceOf(File);
      expect((body.get("AvatarImage") as File).name).toBe("avatar.png");
      expect((body.get("AvatarImage") as File).size).toBe(3);
    });

    test("DELETE false phải reject để page không xóa dòng khỏi UI", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(deleteAdminAccount("QA001")).rejects.toThrow();
      expect(toast.success).not.toHaveBeenCalled();
    });

    test.each([
      { name: "GET", call: () => getListAdminAccount() },
      { name: "POST", call: () => addAdminAccount(payload) },
      { name: "PUT", call: () => updateAdminAccount("QA001", payload) },
      { name: "DELETE", call: () => deleteAdminAccount("QA001") },
    ])("$name giữ status 400 của backend", async ({ call }) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 400 }));
      await expect(call()).rejects.toMatchObject({ status: 400 });
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("GET đã hủy không gọi fetch hoặc phát Toast lỗi", async () => {
      const controller = new AbortController();
      controller.abort();
      global.fetch = jest.fn();
      await expect(getListAdminAccount({ signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
      expect(global.fetch).not.toHaveBeenCalled();
      expect(toast.error).not.toHaveBeenCalled();
    });

    test("GET network lỗi không trả danh sách rỗng thành công", async () => {
      const error = new TypeError("Failed to fetch");
      global.fetch = jest.fn().mockRejectedValue(error);
      await expect(getListAdminAccount()).rejects.toBe(error);
    });

    test("getListAdminAccount trả về danh sách đã chuẩn hóa", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: [
            {
              username: "admin@hca.org.vn",
              fullName: "Admin",
              phone: "0901234567",
              role: 1,
              isActive: true,
              lastAccess: null,
              avatar: null,
            },
          ],
          status: 200,
        }),
      );

      const list = await getListAdminAccount();
      expect(list).toHaveLength(1);
      expect(list[0].username).toBe("admin@hca.org.vn");
    });

    test("addAdminAccount gửi POST và báo lỗi trùng tài khoản 1 lần", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: { username: null },
          status: 200,
        }),
      );

      await expect(
        addAdminAccount({
          username: "dup@hca.org.vn",
          password: "Password123!",
          fullName: "Test",
          phone: "0901234567",
          roleId: 1,
          isActive: true,
        }),
      ).rejects.toThrow("Tài khoản đã tồn tại.");
      expect(toast.error).toHaveBeenCalledTimes(1);
    });

    test("updateAdminAccount gọi PUT /api/AdminAccount/:username", async () => {
      let calledUrl = "";
      let calledMethod = "";
      global.fetch = jest
        .fn()
        .mockImplementation((url: string, init?: RequestInit) => {
          calledUrl = url;
          calledMethod = init?.method ?? "";
          return Promise.resolve(
            createMockResponse({
              body: {
                username: "admin@hca.org.vn",
                fullName: "Tên Mới",
                phone: "0909999999",
                role: 2,
                isActive: false,
                lastAccess: null,
                avatar: null,
              },
              status: 200,
            }),
          );
        });

      const updated = await updateAdminAccount("admin@hca.org.vn", {
        fullName: "Tên Mới",
        phone: "0909999999",
        roleId: 2,
        isActive: false,
      });

      expect(calledMethod).toBe("PUT");
      expect(calledUrl).toContain("/api/AdminAccount/admin%40hca.org.vn");
      expect(updated.fullName).toBe("Tên Mới");
      expect(toast.success).toHaveBeenCalledTimes(1);
    });

    test("deleteAdminAccount gọi DELETE /api/AdminAccount/:username", async () => {
      let calledUrl = "";
      let calledMethod = "";
      global.fetch = jest
        .fn()
        .mockImplementation((url: string, init?: RequestInit) => {
          calledUrl = url;
          calledMethod = init?.method ?? "";
          return Promise.resolve(
            createMockResponse({ body: { success: true }, status: 200 }),
          );
        });

      const ok = await deleteAdminAccount("admin@hca.org.vn");
      expect(ok).toBe(true);
      expect(calledMethod).toBe("DELETE");
      expect(calledUrl).toContain("/api/AdminAccount/admin%40hca.org.vn");
      expect(toast.success).toHaveBeenCalledTimes(1);
    });
  });

  describe("apiRole", () => {
    test.each([null, {}, false])("POST response thiếu vai trò %j không được phát Toast thành công", async (body) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(postRole("VIEW", "Chỉ xem", ["9.1"])).rejects.toThrow();
      expect(toast.success).not.toHaveBeenCalled();
      expect(toast.error).toHaveBeenCalledTimes(1);
    });

    test("PUT dùng API base và cookie credentials từ RoleService", async () => {
      OpenAPI.BASE = "https://api.example.test";
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: { id: 2, code: "VIEW", name: "Chỉ xem", permisions: ["9.1"] } }));
      global.fetch = fetchMock;
      await putRole(2, "VIEW", "Chỉ xem", ["9.1"]);
      expect(fetchMock.mock.calls[0][0]).toBe("https://api.example.test/api/Role/2");
      expect(fetchMock.mock.calls[0][1].credentials).toBe("include");
      expect(new Headers(fetchMock.mock.calls[0][1].headers).get("Authorization")).toBeNull();
    });

    test.each([false, null])("PUT body %j không được phát Toast thành công", async (body) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(putRole(2, "VIEW", "Chỉ xem", ["9.1"])).rejects.toThrow();
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("PUT lỗi 500 từ server không được giả thành vai trò đã cập nhật", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 500, body: { message: "Server Error" } }));
      await expect(putRole(2, "VIEW", "Chỉ xem", ["9.1"])).rejects.toMatchObject({ status: 500 });
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("PUT 204 vẫn thành công và giữ ID/quyền đã gửi", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
      await expect(putRole(2, "VIEW", "Chỉ xem", ["9.1"])).resolves.toEqual({ id: 2, code: "VIEW", name: "Chỉ xem", permissionIds: ["9.1"] });
    });

    test("DELETE false phải reject để page không bỏ vai trò khỏi UI", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: false }));
      await expect(deleteRole(2)).rejects.toThrow();
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("DELETE 204 gửi đúng roleId qua query và chấp nhận body rỗng", async () => {
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
      global.fetch = fetchMock;
      await expect(deleteRole(2)).resolves.toBe(true);
      expect(fetchMock).toHaveBeenCalledWith("/api/Role?roleId=2", expect.objectContaining({ method: "DELETE" }));
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    test("chi tiết gọi GET /api/Role/byid/:id đúng định dạng", async () => {
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: { id: 2, code: "VIEW", name: "Chỉ xem", permisions: ["9.1"] } }));
      global.fetch = fetchMock;
      await expect(getRoleById("2")).resolves.toEqual({ id: 2, code: "VIEW", name: "Chỉ xem", permissionIds: ["9.1"] });
      expect(fetchMock.mock.calls[0][0]).toBe("/api/Role/byid/2");
    });

    test("chi tiết không có ID hoặc rỗng phải báo lỗi", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: null }));
      await expect(getRoleById(999)).rejects.toThrow(/Không tìm thấy/);
    });

    test("POST không tự gán quyền khi request/response không có quyền", async () => {
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: { id: 2, code: "EMPTY", name: "Không quyền", permisions: null } }));
      global.fetch = fetchMock;
      await expect(postRole("EMPTY", "Không quyền", null)).resolves.toMatchObject({ permissionIds: [] });
      expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ code: "EMPTY", name: "Không quyền", permisions: null });
    });

    test("GET đã hủy không gọi fetch hoặc phát Toast lỗi", async () => {
      const controller = new AbortController();
      controller.abort();
      global.fetch = jest.fn();
      await expect(getRole(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
      expect(global.fetch).not.toHaveBeenCalled();
      expect(toast.error).not.toHaveBeenCalled();
    });

    test.each([
      { name: "GET", call: () => getRole() },
      { name: "POST", call: () => postRole("VIEW", "Chỉ xem", ["9.1"]) },
      { name: "PUT", call: () => putRole(2, "VIEW", "Chỉ xem", ["9.1"]) },
      { name: "DELETE", call: () => deleteRole(2) },
    ])("$name giữ HTTP 403 và không báo thành công", async ({ call }) => {
      global.fetch = jest.fn().mockImplementation(() => Promise.resolve(createMockResponse({ status: 403 })));
      await expect(call()).rejects.toMatchObject({ status: 403 });
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("postRole khi id === 0 chỉ hiển thị toast.error 1 lần", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: { id: 0 },
          status: 200,
        }),
      );

      await expect(postRole("ADMIN", "Admin", ["1.1"])).rejects.toThrow(
        "Thêm vai trò thất bại",
      );
      expect(toast.error).toHaveBeenCalledTimes(1);
    });

    test("putRole gọi PUT tới /api/Role/:id qua RoleService với cookie credentials", async () => {
      let calledUrl = "";
      let calledInit: RequestInit | undefined;
      global.fetch = jest
        .fn()
        .mockImplementation((url: string, init?: RequestInit) => {
          calledUrl = url;
          calledInit = init;
          return Promise.resolve(
            createMockResponse({
              body: {
                id: 5,
                code: "MOD",
                name: "Điều phối",
                permisions: ["13.1"],
              },
              status: 200,
            }),
          );
        });

      const role = await putRole(5, "MOD", "Điều phối", ["13.1"]);
      expect(calledUrl).toBe("/api/Role/5");
      expect(calledInit?.method).toBe("PUT");
      expect(calledInit?.credentials).toBe("include");
      expect(new Headers(calledInit?.headers).get("Authorization")).toBeNull();
      expect(role.permissionIds).toEqual(["13.1"]);
    });

    test("getRole & deleteRole hoạt động đúng", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValueOnce(
          createMockResponse({
            body: [{ id: 1, code: "ADMIN", name: "Quản trị", permisions: [] }],
            status: 200,
          }),
        )
        .mockResolvedValueOnce(
          createMockResponse({ body: true, status: 200 }),
        );

      const roles = await getRole();
      expect(roles).toHaveLength(1);
      const deleted = await deleteRole(1);
      expect(deleted).toBe(true);
    });
  });
});

