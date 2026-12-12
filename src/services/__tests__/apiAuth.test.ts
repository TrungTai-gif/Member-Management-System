import authApi, {
  getMyProfile,
  getProfile,
  logoutApi,
  requestPasswordReset,
  resetPassword,
  updateMyProfile,
  verifyResetCode,
} from "../apiAuth";
import loginApi from "../apiLogin";
import { ApiStatusError, handleApiError, setUnauthorizedHandler } from "../apiHelper";
import { ApiError, OpenAPI } from "../generated";
import { createMockResponse } from "../../utils/testHelpers";
import { toast } from "../../utils/toast";

jest.mock("../../utils/toast", () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

// Điều khiển phản hồi fetch để kiểm tra hủy khi request thật sự đang chờ.
const createDeferred = <T>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
};

const profileData = {
  username: "qa@example.test",
  fullName: "Nguyễn An",
  email: "qa@example.test",
  phone: "0903123456",
  roleName: "Quản trị",
  avatarUrl: "/avatars/qa.png",
};

describe("Authenticate APIs (apiLogin & apiAuth)", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    global.fetch = jest.fn().mockRejectedValue(new Error("Chưa cấu hình fetch cho unit test"));
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  describe("loginApi", () => {
    test("trả về thông tin user khi đăng nhập thành công bằng HttpOnly Cookie (token rỗng)", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: {
            token: "",
            fullName: "Admin",
            permisions: ["1.1"],
          },
          status: 200,
        }),
      );

      const res = await loginApi("admin@hca.org.vn", "abc123!");
      expect(res).toEqual({
        token: "",
        fullName: "Admin",
        username: "admin@hca.org.vn",
        permisions: ["1.1"],
      });
      expect(localStorage.getItem("accessToken")).toBeNull();
    });

    test("ném ApiStatusError 401 khi sai thông tin đăng nhập", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: { message: "Sai mật khẩu" },
          status: 401,
        }),
      );

      await expect(loginApi("admin@hca.org.vn", "wrong")).rejects.toMatchObject({
        status: 401,
      });
    });

    test("ném ApiStatusError 500 khi máy chủ lỗi (không nuốt thành sai mật khẩu)", async () => {
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: { message: "Internal Server Error" },
          status: 500,
        }),
      );

      await expect(loginApi("admin@hca.org.vn", "abc123!")).rejects.toBeInstanceOf(
        ApiStatusError,
      );
    });

    test("gửi đúng POST JSON và giữ nguyên mật khẩu, không ghi phiên hoặc tự Toast", async () => {
      const body = { token: "", fullName: "Nguyễn An", permisions: ["9.1", "22.2"] };
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body }));
      global.fetch = fetchMock;
      await expect(loginApi("qa+login@example.test", "  Test+Pass!  ")).resolves.toEqual({
        token: "",
        fullName: "Nguyễn An",
        username: "qa+login@example.test",
        permisions: ["9.1", "22.2"],
      });
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe("/api/Authenticate");
      expect(init.method).toBe("POST");
      expect(init.credentials).toBe("include");
      expect(new Headers(init.headers).get("Content-Type")).toBe("application/json");
      expect(JSON.parse(init.body as string)).toEqual({ userEmail: "qa+login@example.test", password: "  Test+Pass!  " });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(localStorage.length).toBe(0);
      expect(sessionStorage.length).toBe(0);
      expect(toast.success).not.toHaveBeenCalled();
      expect(toast.error).not.toHaveBeenCalled();
    });

    test("chuyển đầy đủ dữ liệu và quyền backend trả về, không tự thêm quyền", async () => {
      const body = {
        token: "",
        fullName: profileData.fullName,
        username: profileData.username,
        roleName: profileData.roleName,
        avatarUrl: profileData.avatarUrl,
        permisions: ["1.1"],
      };
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      const result = await loginApi("qa@example.test", "TestPass123!");
      expect(result).toEqual({
        token: "",
        fullName: profileData.fullName,
        username: profileData.username,
        roleName: profileData.roleName,
        avatar: profileData.avatarUrl,
        permisions: ["1.1"],
      });
      expect(result?.permisions).toEqual(["1.1"]);
    });

    test("đọc đúng avatarUrl và roleName từ response đăng nhập mới của backend", async () => {
      const avatarDataUrl = "data:image/png;base64,iVBORw0KGgo=";
      global.fetch = jest.fn().mockResolvedValue(
        createMockResponse({
          body: {
            token: "",
            fullName: "QA User",
            roleName: "Read only Account",
            permisions: ["1.1", "2.1"],
            avatarUrl: avatarDataUrl,
          },
        }),
      );
      const result = await loginApi("qa@example.test", "TestPass123!");
      expect(result).toEqual({
        token: "",
        fullName: "QA User",
        username: "qa@example.test",
        roleName: "Read only Account",
        avatar: avatarDataUrl,
        permisions: ["1.1", "2.1"],
      });
    });

    test.each([[], null, undefined].map((permisions) => ({ permisions })))(
      "không từ chối đăng nhập hợp lệ chỉ vì tài khoản chưa có quyền: $permisions",
      async ({ permisions }) => {
        const body = { token: "", fullName: "Nguyễn An", permisions };
        global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
        await expect(loginApi("qa@example.test", "TestPass123!")).resolves.toEqual({
          token: "",
          fullName: "Nguyễn An",
          username: "qa@example.test",
          permisions: [],
        });
      },
    );

    test.each([
      { body: null },
      { body: {} },
      { body: [] },
      { body: "<html>Proxy error</html>", isHtml: true },
    ])("response thiếu dữ liệu đăng nhập không được trở thành phiên hợp lệ: %p", async (response) => {
      const server = createMockResponse(response);
      global.fetch = jest.fn().mockResolvedValue(server);
      await expect(loginApi("qa@example.test", "TestPass123!")).resolves.toBeNull();
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("HTTP 204 trả null và không cố parse JSON rỗng", async () => {
      const response = createMockResponse({ status: 204 });
      const readJson = jest.spyOn(response, "json");
      global.fetch = jest.fn().mockResolvedValue(response);
      await expect(loginApi("qa@example.test", "TestPass123!")).resolves.toBeNull();
      expect(readJson).not.toHaveBeenCalled();
      expect(toast.success).not.toHaveBeenCalled();
    });

    test.each([null, "", " \t\n ", 123].map((fullName) => ({ fullName })))(
      "fullName rỗng hoặc sai kiểu không được đưa tới AuthProvider: $fullName",
      async ({ fullName }) => {
        global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: { token: "", fullName, permisions: [] } }));
        await expect(loginApi("qa@example.test", "TestPass123!")).resolves.toBeNull();
      },
    );

    test.each([
      "19.1",
      { "9.1": true },
      9,
      ["9.1", null],
      [9],
    ].map((permisions) => ({ permisions })))(
      "không trả phiên có định dạng quyền sai: $permisions",
      async ({ permisions }) => {
        global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: { token: "opaque-test-token", fullName: "Nguyễn An", permisions } }));
        await expect(loginApi("qa@example.test", "TestPass123!")).resolves.toBeNull();
      },
    );

    test("JSON hỏng không trở thành kết quả đăng nhập thành công", async () => {
      const error = new SyntaxError("Invalid login JSON");
      const response = createMockResponse({ body: { token: "opaque-test-token" } });
      response.json = jest.fn().mockRejectedValue(error);
      const logged = jest.spyOn(console, "error").mockImplementation(() => undefined);
      global.fetch = jest.fn().mockResolvedValue(response);
      await expect(loginApi("qa@example.test", "TestPass123!")).resolves.toBeNull();
      expect(logged).toHaveBeenCalledWith(error);
    });

    test.each([400, 401])("HTTP %i báo sai thông tin chung, không lộ chi tiết tài khoản", async (status) => {
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ status, body: { message: "User exists but password is wrong" } }));
      global.fetch = fetchMock;
      await expect(loginApi("qa@example.test", "wrong-password")).rejects.toMatchObject({
        name: "ApiStatusError", status, message: "Email hoặc mật khẩu không chính xác.",
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(toast.error).not.toHaveBeenCalled();
    });

    test.each([403, 404, 429, 500, 503])("HTTP %i giữ status và không bị biến thành sai mật khẩu", async (status) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status, body: { message: "Không thể xử lý yêu cầu" } }));
      const failure = await loginApi("qa@example.test", "TestPass123!").catch((error: unknown) => error);
      expect(failure).toMatchObject({ name: "ApiStatusError", status });
      expect(failure).toHaveProperty("message", expect.not.stringContaining("Email hoặc mật khẩu không chính xác."));
    });

    test("HTTP 403 giữ nguyên thông báo chi tiết tài khoản ngưng hoạt động từ BE", async () => {
      const beMessage =
        "Tài khoản hội viên đang ngưng hoạt động, vui lòng liên hệ Văn phòng HCA để kích hoạt lại.";
      global.fetch = jest
        .fn()
        .mockResolvedValue(
          createMockResponse({ status: 403, body: { message: beMessage } }),
        );
      await expect(loginApi("qa@example.test", "TestPass123!")).rejects.toMatchObject({
        name: "ApiStatusError",
        status: 403,
        message: beMessage,
      });
    });

    test("HTTP 500 có body HTML không làm lộ HTML/stack trace trong lỗi", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 500, isHtml: true, body: "<html>private-server-detail</html>" }));
      await expect(loginApi("qa@example.test", "TestPass123!")).rejects.toMatchObject({
        status: 500, message: "Đăng nhập thất bại.",
      });
    });

    test.each([
      new TypeError("Failed to fetch"),
      new DOMException("Request timed out", "TimeoutError"),
    ])("giữ nguyên lỗi network/timeout, không đổi thành sai mật khẩu: %p", async (error) => {
      global.fetch = jest.fn().mockRejectedValue(error);
      await expect(loginApi("qa@example.test", "TestPass123!")).rejects.toBe(error);
    });

    test("lỗi hủy từ dependency không bị biến thành lỗi đăng nhập sai", async () => {
      global.fetch = jest.fn().mockRejectedValue(new DOMException("Request aborted", "AbortError"));
      await expect(loginApi("qa@example.test", "TestPass123!")).rejects.toMatchObject({ name: "AbortError" });
      expect(toast.error).not.toHaveBeenCalled();
    });

    test("đăng nhập thất bại không tự xóa hoặc thay phiên đang lưu", async () => {
      localStorage.setItem("accessToken", "existing-test-token");
      sessionStorage.setItem("currentUser", JSON.stringify({ fullName: "Phiên đang lưu" }));
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 401 }));
      await expect(loginApi("qa@example.test", "wrong-password")).rejects.toMatchObject({ status: 401 });
      expect(localStorage.getItem("accessToken")).toBe("existing-test-token");
      expect(sessionStorage.getItem("currentUser")).toBe(JSON.stringify({ fullName: "Phiên đang lưu" }));
    });

    test("chuyển tiếp cấu hình credentials để browser gửi cookie khi được bật", async () => {
      const originalCredentials = OpenAPI.CREDENTIALS;
      const originalWithCredentials = OpenAPI.WITH_CREDENTIALS;
      try {
        OpenAPI.WITH_CREDENTIALS = true;
        OpenAPI.CREDENTIALS = "include";
        const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: { token: "", fullName: "Nguyễn An", permisions: [] } }));
        global.fetch = fetchMock;
        await loginApi("qa@example.test", "TestPass123!");
        expect(fetchMock.mock.calls[0][1].credentials).toBe("include");
      } finally {
        OpenAPI.CREDENTIALS = originalCredentials;
        OpenAPI.WITH_CREDENTIALS = originalWithCredentials;
      }
    });

    test("hai request trả ngược thứ tự vẫn trả đúng dữ liệu riêng, không ghi phiên", async () => {
      const firstResponse = createDeferred<Response>();
      const secondResponse = createDeferred<Response>();
      const first = { token: "", fullName: "Người thứ nhất", username: "first@example.test", permisions: ["1.1"] };
      const second = { token: "", fullName: "Người thứ hai", username: "second@example.test", permisions: [] };
      const fetchMock = jest.fn()
        .mockImplementationOnce(() => firstResponse.promise)
        .mockImplementationOnce(() => secondResponse.promise);
      global.fetch = fetchMock;
      const firstRequest = loginApi("first@example.test", "FirstPass123!");
      const secondRequest = loginApi("second@example.test", "SecondPass123!");
      secondResponse.resolve(createMockResponse({ body: second }));
      await expect(secondRequest).resolves.toEqual(second);
      firstResponse.resolve(createMockResponse({ body: first }));
      await expect(firstRequest).resolves.toEqual(first);
      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(JSON.parse(fetchMock.mock.calls[0][1].body as string).userEmail).toBe("first@example.test");
      expect(JSON.parse(fetchMock.mock.calls[1][1].body as string).userEmail).toBe("second@example.test");
      expect(localStorage.length).toBe(0);
      expect(sessionStorage.length).toBe(0);
    });
  });

  describe("authApi (verify cookie) & logoutApi", () => {
    test("gọi GET /api/Authenticate/verify kèm credentials include (không đọc token từ storage)", async () => {
      let calledUrl = "";
      let calledInit: RequestInit | undefined;
      global.fetch = jest.fn().mockImplementation((url: string, init?: RequestInit) => {
        calledUrl = url;
        calledInit = init;
        return Promise.resolve(
          createMockResponse({
            body: { valid: true, fullName: "Nguyễn A", permisions: ["1.1"] },
            status: 200,
          }),
        );
      });

      const res = await authApi();
      expect(calledUrl).toBe("/api/Authenticate/verify");
      expect(calledInit?.credentials).toBe("include");
      expect(res?.fullName).toBe("Nguyễn A");
    });

    test("trả về null khi verify trả 401", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValue(createMockResponse({ body: {}, status: 401 }));

      const res = await authApi();
      expect(res).toBeNull();
    });

    test("logoutApi gọi POST /api/Authenticate/logout và bỏ qua 404/401", async () => {
      const fetchMock = jest
        .fn()
        .mockResolvedValueOnce(createMockResponse({ status: 404 }))
        .mockResolvedValueOnce(createMockResponse({ status: 401 }));
      global.fetch = fetchMock;

      await expect(logoutApi()).resolves.toBeUndefined();
      await expect(logoutApi()).resolves.toBeUndefined();
      expect(fetchMock.mock.calls[0][0]).toBe("/api/Authenticate/logout");
      expect(fetchMock.mock.calls[0][1].method).toBe("POST");
      expect(fetchMock.mock.calls[0][1].credentials).toBe("include");
    });

    test("handleApiError kích hoạt unauthorizedHandler khi gặp HTTP 401 và bỏ qua với 403/500", () => {
      const handler = jest.fn();
      setUnauthorizedHandler(handler);
      try {
        expect(() =>
          handleApiError(
            new ApiError(
              { method: "GET", url: "/api/Individual" },
              { url: "/api/Individual", ok: false, status: 403, statusText: "Forbidden", body: null },
              "Forbidden",
            ),
            "Lỗi",
          ),
        ).toThrow("Lỗi");
        expect(handler).not.toHaveBeenCalled();

        expect(() =>
          handleApiError(
            new ApiError(
              { method: "GET", url: "/api/Individual" },
              { url: "/api/Individual", ok: false, status: 401, statusText: "Unauthorized", body: null },
              "Unauthorized",
            ),
            "Lỗi",
          ),
        ).toThrow("Lỗi");
        expect(handler).toHaveBeenCalledTimes(1);
      } finally {
        setUnauthorizedHandler(null);
      }
    });
  });

  describe("getProfile, getMyProfile & updateMyProfile", () => {
    test("getProfile hỗ trợ AbortSignal và không toast lỗi khi bị hủy", async () => {
      const controller = new AbortController();
      global.fetch = jest.fn().mockImplementation(
        () =>
          new Promise((resolve) => {
            setTimeout(
              () =>
                resolve(
                  createMockResponse({
                    body: { memberCode: "DN01" },
                    status: 200,
                  }),
                ),
              50,
            );
          }),
      );

      const promise = getProfile("DN01", controller.signal);
      controller.abort();

      await expect(promise).rejects.toMatchObject({ name: "AbortError" });
      expect(toast.error).not.toHaveBeenCalled();
    });

    test("getMyProfile và updateMyProfile gọi đúng endpoint AdminAccountService", async () => {
      const calls: Array<{ url: string; method: string }> = [];
      global.fetch = jest
        .fn()
        .mockImplementation((url: string, init?: RequestInit) => {
          calls.push({ url, method: init?.method ?? "GET" });
          return Promise.resolve(
            createMockResponse({
              body: {
                userName: "admin@hca.org.vn",
                fullName: "Nguyễn Văn Mới",
                email: "admin@hca.org.vn",
                phone: "0901234567",
                roleId: 3,
                roleName: "Admin",
                isActive: true,
                avatar: null,
              },
              status: 200,
            }),
          );
        });

      const loaded = await getMyProfile("admin@hca.org.vn");
      expect(loaded.username).toBe("admin@hca.org.vn");

      const updated = await updateMyProfile({
        username: "admin@hca.org.vn",
        fullName: "Nguyễn Văn Mới",
        phone: "0901234567",
      });
      expect(updated.fullName).toBe("Nguyễn Văn Mới");
      expect(calls).toEqual([
        { url: "/api/AdminAccount/byusername/admin%40hca.org.vn", method: "GET" },
        { url: "/api/AdminAccount/admin%40hca.org.vn", method: "PUT" },
      ]);
      expect(toast.success).toHaveBeenCalledTimes(1);
    });
  });

  describe("Forgot password flow", () => {
    test("gọi đủ 3 endpoint forgot-password, verify-reset-code, reset-password", async () => {
      const calls: string[] = [];
      global.fetch = jest.fn().mockImplementation((url: string) => {
        calls.push(url);
        return Promise.resolve(
          createMockResponse({ body: { success: true }, status: 200 }),
        );
      });

      await requestPasswordReset("admin@hca.org.vn");
      await verifyResetCode("admin@hca.org.vn", "123456");
      await resetPassword("admin@hca.org.vn", "123456", "NewPass123!");

      expect(calls).toEqual([
        "/api/Authenticate/forgot-password",
        "/api/Authenticate/verify-reset-code",
        "/api/Authenticate/reset-password",
      ]);
    });

    test("báo Không thể gửi mã xác nhận khi 404 và giữ lỗi OTP sai (400)", async () => {
      global.fetch = jest
        .fn()
        .mockResolvedValueOnce(
          createMockResponse({ status: 404 }),
        )
        .mockResolvedValueOnce(
          createMockResponse({ body: { message: "Bad code" }, status: 400 }),
        );

      await expect(requestPasswordReset("missing@hca.org.vn")).rejects.toThrow(
        "Không thể gửi mã xác nhận.",
      );
      await expect(verifyResetCode("admin@hca.org.vn", "000000")).rejects.toThrow(
        "Mã xác nhận không đúng.",
      );
    });
  });

  describe("xác minh phiên bằng HttpOnly Cookie", () => {
    test("gửi request verify với cookie credentials và không tự ghi/xóa cache user", async () => {
      localStorage.setItem("currentUser", JSON.stringify({ fullName: "Người dùng đã lưu" }));
      const fetchMock = jest.fn().mockImplementation(() => Promise.resolve(
        createMockResponse({ body: { valid: true, permisions: ["9.1"] } }),
      ));
      global.fetch = fetchMock;
      await authApi();
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe("/api/Authenticate/verify");
      expect(init.method).toBe("GET");
      expect(init.credentials).toBe("include");
      expect(new Headers(init.headers).get("Authorization")).toBeNull();
      expect(JSON.parse(localStorage.getItem("currentUser")!)).toEqual({ fullName: "Người dùng đã lưu" });
    });

    test("valid=false hoặc status=false không được coi là phiên hợp lệ dù HTTP 200 và có quyền", async () => {
      global.fetch = jest.fn().mockResolvedValueOnce(createMockResponse({
        body: { valid: false, fullName: "Không được cấp phiên", permisions: ["9.1"] },
      })).mockResolvedValueOnce(createMockResponse({
        body: { status: false, fullName: "Không được cấp phiên", permisions: ["9.1"] },
      }));
      await expect(authApi()).resolves.toBeNull();
      await expect(authApi()).resolves.toBeNull();
    });

    test("chấp nhận response chỉ trả { status: true } từ BE mới", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({
        body: { status: true },
        status: 200,
      }));
      await expect(authApi()).resolves.toEqual({ status: true });
    });

    test("verify 204 không có dữ liệu trả null, không trả phiên thành công giả", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
      await expect(authApi()).resolves.toBeNull();
    });

    test.each([
      { body: null },
      { body: [] },
      { body: "<html>Proxy error</html>", isHtml: true },
    ])("verify không có object phản hồi hợp lệ phải trả null: %p", async (response) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse(response));
      await expect(authApi()).resolves.toBeNull();
    });

    test("giữ tương thích response quyền chưa có cờ valid", async () => {
      const body = { fullName: "Nguyễn An", permisions: [] };
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(authApi()).resolves.toEqual(body);
    });

    test("verify 403 trả null; việc xóa storage thuộc về AuthProvider", async () => {
      localStorage.setItem("currentUser", JSON.stringify({ fullName: "Phiên cũ", permisions: [] }));
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 403, body: {} }));
      await expect(authApi()).resolves.toBeNull();
      expect(localStorage.getItem("currentUser")).not.toBeNull();
      expect(toast.error).not.toHaveBeenCalled();
    });

    test.each([404, 500, 503])("verify HTTP %i không bị hiểu nhầm thành hết phiên", async (status) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status, body: { message: "Không thể xử lý" } }));
      await expect(authApi()).rejects.toMatchObject({ name: "ApiStatusError", status });
      expect(toast.error).not.toHaveBeenCalled();
    });

    test.each([
      new TypeError("Failed to fetch"),
      new DOMException("Request timed out", "TimeoutError"),
    ])("verify giữ lỗi network/timeout để caller xử lý: %p", async (error) => {
      global.fetch = jest.fn().mockRejectedValue(error);
      await expect(authApi()).rejects.toBe(error);
    });

    test("signal đã hủy không gửi request verify hoặc báo lỗi người dùng", async () => {
      const controller = new AbortController();
      controller.abort();
      await expect(authApi(controller.signal)).rejects.toMatchObject({ name: "AbortError" });
      expect(global.fetch).not.toHaveBeenCalled();
      expect(toast.error).not.toHaveBeenCalled();
    });
  });

  describe("getProfile theo mã tài khoản/hội viên", () => {
    test("encode mã trên URL và giữ nguyên hồ sơ hội viên", async () => {
      const body = { memberCode: "DV01", fullName: "Công ty Demo", email: "contact@example.test" };
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body }));
      global.fetch = fetchMock;
      await expect(getProfile("DV/01?#")).resolves.toEqual(body);
      expect(fetchMock.mock.calls[0][0]).toBe("/api/Authenticate/profile/DV%2F01%3F%23");
      expect(toast.error).not.toHaveBeenCalled();
    });

    test("hồ sơ quản trị hợp lệ không bắt buộc có memberCode", async () => {
      const body = { userName: "admin@example.test", fullName: "Quản trị viên", roleId: 3 };
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body }));
      await expect(getProfile("admin@example.test")).resolves.toEqual(body);
      expect(toast.error).not.toHaveBeenCalled();
    });

    test.each([
      { body: null },
      { body: { memberCode: null } },
      { body: [] },
      { body: "<html>Server error</html>", isHtml: true },
    ])("không trả hồ sơ thành công khi response không dùng được: %p", async (response) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse(response));
      await expect(getProfile("DV01")).rejects.toThrow("Không thể lấy thông tin profile");
      expect(toast.error).toHaveBeenCalledTimes(1);
    });

    test.each([404, 503])("HTTP %i giữ thông báo tương thích với Sponsor, chỉ Toast một lần", async (status) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status, body: { message: "Không thể xử lý" } }));
      await expect(getProfile("DV01")).rejects.toThrow("Không thể lấy thông tin profile");
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("lỗi network lấy hồ sơ không bị trả thành object rỗng", async () => {
      global.fetch = jest.fn().mockRejectedValue(new TypeError("Failed to fetch"));
      await expect(getProfile("DV01")).rejects.toThrow("Không thể lấy thông tin profile");
      expect(toast.error).toHaveBeenCalledTimes(1);
    });
  });

  describe("getMyProfile", () => {
    test("mapping đầy đủ hồ sơ hiện tại, không tự thay đổi storage", async () => {
      localStorage.setItem("currentUser", "unchanged-test-value");
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: profileData }));
      await expect(getMyProfile("qa@example.test")).resolves.toEqual({
        username: profileData.username,
        fullName: profileData.fullName,
        email: profileData.email,
        phone: profileData.phone,
        roleName: profileData.roleName,
        avatar: profileData.avatarUrl,
        roleId: null,
      });
      expect(localStorage.getItem("currentUser")).toBe("unchanged-test-value");
    });

    test("mapping các alias đã hỗ trợ cho username, tên, vai trò và email", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({
        body: { userName: "qa@example.test", name: "Nguyễn An", role: "Quản trị" },
      }));
      await expect(getMyProfile("qa@example.test")).resolves.toEqual({
        username: "qa@example.test", fullName: "Nguyễn An", email: "qa@example.test",
        phone: "", roleId: "Quản trị", roleName: "Quản trị", avatar: null,
      });
    });

    test("trường tùy chọn bị thiếu không làm hỏng hồ sơ còn hợp lệ", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ body: { username: "qa@example.test" } }));
      await expect(getMyProfile("qa@example.test")).resolves.toEqual({
        username: "qa@example.test", email: "qa@example.test", fullName: "", phone: "", roleId: null, roleName: "", avatar: null,
      });
    });

    test.each([
      { body: null },
      { status: 204 },
      { body: [] },
      { body: "<html>Server error</html>", isHtml: true },
    ])("response không phải hồ sơ không được biến thành hồ sơ trống thành công: %p", async (response) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse(response));
      await expect(getMyProfile("qa@example.test")).rejects.toBeInstanceOf(Error);
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("JSON lỗi không bị biến thành hồ sơ trống thành công", async () => {
      const error = new SyntaxError("Invalid JSON");
      const response = createMockResponse({ body: profileData });
      response.json = jest.fn().mockRejectedValue(error);
      const logged = jest.spyOn(console, "error").mockImplementation(() => undefined);
      global.fetch = jest.fn().mockResolvedValue(response);
      await expect(getMyProfile("qa@example.test")).rejects.toBeInstanceOf(Error);
      expect(logged).toHaveBeenCalledWith(error);
    });

    test.each([401, 500])("HTTP %i khi đọc hồ sơ giữ đúng status", async (status) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status, body: { message: "Không thể tải" } }));
      await expect(getMyProfile("qa@example.test")).rejects.toMatchObject({ name: "ApiStatusError", status });
    });

    test("network thất bại không bị trả thành hồ sơ rỗng", async () => {
      const error = new TypeError("Failed to fetch");
      global.fetch = jest.fn().mockRejectedValue(error);
      await expect(getMyProfile("qa@example.test")).rejects.toBe(error);
    });

    test("hủy khi fetch đang chờ chặn phản hồi muộn và hủy signal của request", async () => {
      const response = createDeferred<Response>();
      const started = createDeferred<RequestInit>();
      global.fetch = jest.fn().mockImplementation((_url: string, init: RequestInit) => {
        started.resolve(init);
        return response.promise;
      });
      const controller = new AbortController();
      const request = getMyProfile("qa@example.test", controller.signal);
      const init = await started.promise;
      controller.abort();
      response.resolve(createMockResponse({ body: profileData }));
      await expect(request).rejects.toMatchObject({ name: "AbortError" });
      expect(init.signal?.aborted).toBe(true);
      expect(toast.error).not.toHaveBeenCalled();
    });
  });

  describe("updateMyProfile multipart và lỗi thao tác", () => {
    test("gửi đúng field, không gửi mật khẩu/avatar khi không chỉnh", async () => {
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: profileData }));
      global.fetch = fetchMock;
      await expect(updateMyProfile({ username: "qa@example.test", fullName: "Nguyễn An", email: "qa@example.test", phone: "0903123456", roleId: 3, isActive: true }))
        .resolves.toEqual({
          username: profileData.username,
          fullName: profileData.fullName,
          email: profileData.email,
          phone: profileData.phone,
          roleName: profileData.roleName,
          avatar: profileData.avatarUrl,
          roleId: 3,
          isActive: true,
        });
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe("/api/AdminAccount/qa%40example.test");
      expect(init.method).toBe("PUT");
      expect(init.body).toBeInstanceOf(FormData);
      const body = init.body as FormData;
      expect(body.get("UserName")).toBe("qa@example.test");
      expect(body.get("FullName")).toBe("Nguyễn An");
      expect(body.get("Email")).toBe("qa@example.test");
      expect(body.get("Phone")).toBe("0903123456");
      expect(body.get("RoleId")).toBe("3");
      expect(body.get("IsActive")).toBe("true");
      expect(body.has("Password")).toBe(false);
      expect(body.has("AvatarImage")).toBe(false);
      expect(new Headers(init.headers).has("Content-Type")).toBe(false);
      expect(toast.success).toHaveBeenCalledTimes(1);
    });

    test("gửi File avatar thật trong FormData và giữ nguyên mật khẩu được truyền", async () => {
      const avatar = new File(["avatar-bytes"], "avatar.png", { type: "image/png" });
      // jsdom thiếu hai API Blob mà client codegen dùng để nhận diện File trên browser.
      Object.defineProperties(avatar, { stream: { value: jest.fn() }, arrayBuffer: { value: jest.fn() } });
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: profileData }));
      global.fetch = fetchMock;
      await updateMyProfile({ username: "qa@example.test", fullName: "Nguyễn An", phone: "0903123456", newPassword: "  TestPass123!  ", avatarImage: avatar });
      const body = fetchMock.mock.calls[0][1].body as FormData;
      expect(body.get("Password")).toBe("  TestPass123!  ");
      const uploaded = body.get("AvatarImage") as File;
      expect(uploaded).toBeInstanceOf(File);
      expect(uploaded.name).toBe("avatar.png");
      expect(uploaded.type).toBe("image/png");
      expect(uploaded.size).toBe(avatar.size);
    });

    test("PUT 204 vẫn thành công và dùng lại tên/số điện thoại đã gửi", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 204 }));
      const updated = await updateMyProfile({ username: "qa@example.test", fullName: "Nguyễn An", phone: "0903123456" });
      expect(updated).toMatchObject({ username: "qa@example.test", fullName: "Nguyễn An", phone: "0903123456" });
      expect(toast.success).toHaveBeenCalledTimes(1);
    });

    test("fallback email từ alias userName nhất quán với GET hồ sơ", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({
        body: { userName: "qa@example.test", fullName: "Nguyễn An", phone: "0903123456" },
      }));
      const updated = await updateMyProfile({ username: "qa@example.test", fullName: "Nguyễn An", phone: "0903123456" });
      expect(updated.username).toBe("qa@example.test");
      expect(updated.email).toBe("qa@example.test");
    });

    test("PUT không gửi Avatar/AvatarUrl và chỉ lấy avatarUrl khi response có trường avatarUrl", async () => {
      const avatarDataUrl = "data:image/png;base64,iVBORw0KGgo=";
      const fetchMock = jest.fn().mockResolvedValue(
        createMockResponse({ body: { ...profileData, avatar: "iVBORw0KGgo=", avatarUrl: avatarDataUrl } }),
      );
      global.fetch = fetchMock;
      const updated = await updateMyProfile({
        username: "qa@example.test",
        fullName: "Nguyễn An",
        phone: "0903123456",
      });
      const body = fetchMock.mock.calls[0][1].body as FormData;
      expect(body.has("Avatar")).toBe(false);
      expect(body.has("AvatarUrl")).toBe(false);
      expect(body.has("AvatarImage")).toBe(false);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(updated.avatar).toBe(avatarDataUrl);
    });

    test("validation 400 giữ nguyên lý do và chỉ hiện một Toast lỗi", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({
        status: 400, body: { errors: { Phone: ["Số điện thoại không hợp lệ"] } },
      }));
      await expect(updateMyProfile({ username: "qa@example.test", fullName: "Nguyễn An", phone: "invalid" }))
        .rejects.toMatchObject({ status: 400, message: expect.stringContaining("Số điện thoại không hợp lệ") });
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("server 503 không hiện Toast thành công hoặc nuốt lỗi", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 503, body: { message: "Dịch vụ tạm ngừng" } }));
      await expect(updateMyProfile({ username: "qa@example.test", fullName: "Nguyễn An", phone: "0903123456" }))
        .rejects.toMatchObject({ status: 503 });
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(toast.success).not.toHaveBeenCalled();
    });

    test("lỗi network được truyền lại và không hiện Toast thành công", async () => {
      const error = new TypeError("Failed to fetch");
      global.fetch = jest.fn().mockRejectedValue(error);
      await expect(updateMyProfile({ username: "qa@example.test", fullName: "Nguyễn An", phone: "0903123456" })).rejects.toBe(error);
      expect(toast.error).toHaveBeenCalledTimes(1);
      expect(toast.success).not.toHaveBeenCalled();
    });
  });

  describe("Payload và lỗi của luồng đặt lại mật khẩu", () => {
    const operations = [
      { name: "forgot-password", call: () => requestPasswordReset("  qa@example.test  "), body: { email: "qa@example.test" } },
      { name: "verify-reset-code", call: () => verifyResetCode("  qa@example.test  ", "  001234  "), body: { email: "qa@example.test", code: "001234" } },
      { name: "reset-password", call: () => resetPassword("  qa@example.test  ", "  001234  ", "  TestPass123!  "), body: { email: "qa@example.test", code: "001234", newPassword: "  TestPass123!  " } },
    ];

    test.each(operations)("$name gửi đúng JSON; trim email/OTP nhưng không sửa password", async ({ name, call, body }) => {
      const fetchMock = jest.fn().mockResolvedValue(createMockResponse({ body: { success: true, valid: true } }));
      global.fetch = fetchMock;
      await call();
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe(`/api/Authenticate/${name}`);
      expect(init.method).toBe("POST");
      expect(new Headers(init.headers).get("Content-Type")).toBe("application/json");
      expect(JSON.parse(init.body as string)).toEqual(body);
    });

    test.each(operations)("$name giữ lỗi 503 và không báo nhầm mã OTP sai", async ({ call }) => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 503, body: { message: "Dịch vụ tạm ngừng" } }));
      const failure = await call().catch((error: unknown) => error);
      expect(failure).toMatchObject({
        status: 503,
        message: expect.stringContaining("Dịch vụ tạm ngừng"),
      });
      expect(failure).toHaveProperty("message", expect.not.stringContaining("Mã xác nhận không đúng."));
    });

    test.each(operations)("$name không biến lỗi network thành lỗi nghiệp vụ", async ({ call }) => {
      const error = new TypeError("Failed to fetch");
      global.fetch = jest.fn().mockRejectedValue(error);
      await expect(call()).rejects.toBe(error);
    });

    test("reset-password 400 vẫn thông báo đúng khi mã xác nhận sai", async () => {
      global.fetch = jest.fn().mockResolvedValue(createMockResponse({ status: 400, body: { message: "Mã xác nhận không đúng." } }));
      await expect(resetPassword("qa@example.test", "invalid-code", "TestPass123!"))
        .rejects.toMatchObject({ status: 400, message: "Mã xác nhận không đúng." });
    });
  });
});

