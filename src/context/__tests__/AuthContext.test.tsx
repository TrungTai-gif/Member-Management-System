import { useEffect } from "react";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { AuthProvider, useAuth } from "../AuthContext";
import authApi, { logoutApi } from "../../services/apiAuth";
import { notifyUnauthorized } from "../../services/apiHelper";
import { usePermission } from "../../hooks/usePermission";
import { clearCategoryCache, fetchCategoryWithCache, getCachedCategoryData } from "../../services/categoryCache";
import { toast } from "../../utils/toast";
import type { CurrentUser, LoginApiResponse, VerifyAuthResponse } from "../../types/auth";

jest.mock("../../services/apiAuth", () => ({
  ...jest.requireActual("../../services/apiAuth"),
  __esModule: true,
  default: jest.fn(),
  logoutApi: jest.fn(() => Promise.resolve()),
}));
const verify = authApi as jest.MockedFunction<typeof authApi>;
const logoutMock = logoutApi as jest.MockedFunction<typeof logoutApi>;
const savedUser: CurrentUser = { fullName: "Nguyễn An", username: "an@example.test", roleName: "Quản trị", avatar: "/avatars/an.png", permisions: ["9.1", "9.3"] };
const loginData: LoginApiResponse = { token: "", fullName: "Trần Bình", username: "binh@example.test", roleName: "Chỉ xem", avatar: null, permisions: ["2.1"] };
const originalSetItem = Storage.prototype.setItem;

// Lưu fixture user cache vào storage thật của JSDOM.
function seedSession(storage: Storage = localStorage, user: unknown = savedUser) {
  storage.setItem("currentUser", JSON.stringify(user));
}

function renderAuth() {
  return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

// Điều khiển thứ tự response; promise không tự bỏ kết quả khi signal bị hủy.
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => { resolve = resolvePromise; reject = rejectPromise; });
  return { promise, resolve, reject };
}

// Mô phỏng lỗi hết quota khi ghi cache currentUser.
function failUserWrites() {
  return jest.spyOn(Storage.prototype, "setItem").mockImplementation(function (this: Storage, key: string, value: string) {
    if (key === "currentUser") throw new DOMException("Storage quota", "QuotaExceededError");
    originalSetItem.call(this, key, value);
  });
}

describe("AuthContext — xác thực HttpOnly Cookie, storage và phân quyền", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    clearCategoryCache();
    verify.mockResolvedValue({ valid: true, fullName: "Tên từ máy chủ", permisions: ["9.1"] });
    logoutMock.mockResolvedValue(undefined);
    jest.spyOn(console, "error").mockImplementation(() => { });
  });
  afterEach(() => {
    cleanup();
    jest.restoreAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    clearCategoryCache();
  });

  test("useAuth ngoài Provider báo lỗi rõ ràng", () => {
    expect(() => renderHook(() => useAuth())).toThrow(/AuthProvider/);
  });

  test("chưa đăng nhập: verify trả null sẽ xóa user cache còn sót, báo hết phiên và không xác thực", async () => {
    const toastSpy = jest.spyOn(toast, "error").mockImplementation(() => "");
    localStorage.setItem("currentUser", JSON.stringify(savedUser));
    verify.mockResolvedValueOnce(null);
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(verify).toHaveBeenCalledWith(expect.any(AbortSignal));
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("currentUser")).toBeNull();
    expect(toastSpy).toHaveBeenCalledWith(
      "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
    );
  });

  test("khách mở /login chưa có cache và verify trả null không hiển thị toast hết phiên", async () => {
    const toastSpy = jest.spyOn(toast, "error").mockImplementation(() => "");
    verify.mockResolvedValueOnce(null);
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(toastSpy).not.toHaveBeenCalled();
  });

  test("lúc khởi tạo phải chờ verify cookie, chưa cấp quyền từ cache trong lúc chờ", async () => {
    seedSession();
    const response = deferred<VerifyAuthResponse | null>();
    verify.mockReturnValueOnce(response.promise);
    const { result } = renderHook(() => ({ auth: useAuth(), permissions: usePermission() }), { wrapper: AuthProvider });
    expect(result.current.auth.isLoading).toBe(true);
    expect(result.current.auth.isAuthenticated).toBe(false);
    expect(result.current.permissions.hasPermission("9.3")).toBe(false);
    await act(async () => response.resolve({ valid: true, permisions: ["9.1"] }));
    expect(result.current.auth.isLoading).toBe(false);
    expect(result.current.permissions.hasPermission("9.1")).toBe(true);
    expect(result.current.permissions.hasPermission("9.3")).toBe(false);
  });

  test("verify cập nhật quyền thật vào localStorage, không giữ quyền đã bị thu hồi", async () => {
    seedSession(localStorage);
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toEqual({ ...savedUser, fullName: "Tên từ máy chủ", permisions: ["9.1"] });
    expect(JSON.parse(localStorage.getItem("currentUser")!)).toEqual({ ...savedUser, fullName: "Tên từ máy chủ", permisions: ["9.1"] });
    expect(verify).toHaveBeenCalledWith(expect.any(AbortSignal));
  });

  test("permissions rỗng từ server phải thu hồi toàn bộ quyền cache, vẫn cho đăng nhập tài khoản chưa có quyền", async () => {
    seedSession();
    verify.mockResolvedValueOnce({ valid: true, permisions: [] });
    const { result } = renderHook(() => ({ auth: useAuth(), permissions: usePermission() }), { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.auth.isLoading).toBe(false));
    expect(result.current.auth.isAuthenticated).toBe(true);
    expect(result.current.auth.user?.permisions).toEqual([]);
    expect(result.current.permissions.hasPermission("9.1")).toBe(false);
  });

  test("avatar null từ API xóa avatar cũ, không tự fallback lại ảnh cache", async () => {
    seedSession();
    verify.mockResolvedValueOnce({ valid: true, avatarUrl: null, permisions: [] });
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user?.avatar).toBeNull();
    expect(JSON.parse(localStorage.getItem("currentUser")!).avatar).toBeNull();
  });

  test("verify có quyền nhưng không có cache dùng tên mặc định, không bịa thông tin cá nhân", async () => {
    verify.mockResolvedValueOnce({ valid: true, permisions: ["9.1"] });
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toMatchObject({ fullName: "Người dùng", permisions: ["9.1"] });
    expect(result.current.user?.username).toBeUndefined();
  });

  test("verify không hợp lệ xóa localStorage và không xác thực", async () => {
    seedSession(localStorage);
    verify.mockResolvedValueOnce(null);
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test.each([{ valid: true }, { status: true }])("verify chỉ trả %p giữ fallback cache hợp lệ trong storage (hỗ trợ F5 và mở tab mới)", async (verifyBody) => {
    seedSession(localStorage);
    verify.mockResolvedValueOnce(verifyBody);
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toEqual(savedUser);
    expect(result.current.isAuthenticated).toBe(true);
  });

  test.each([new TypeError("Failed to fetch"), new Error("HTTP 503"), new DOMException("Timeout", "TimeoutError")])("lỗi tạm thời %p giữ fallback cache hợp lệ theo luồng hiện có", async (error) => {
    seedSession();
    verify.mockRejectedValueOnce(error);
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toEqual(savedUser);
    expect(result.current.isAuthenticated).toBe(true);
  });

  test("không có user cache khi verify không trả profile thì không tự tạo phiên", async () => {
    verify.mockResolvedValueOnce({ valid: true });
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  test("JSON cache hỏng không làm crash và không được xác thực", async () => {
    localStorage.setItem("currentUser", "{broken");
    verify.mockResolvedValueOnce({ valid: true });
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test.each([
    { label: "null", value: null }, { label: "boolean", value: true }, { label: "number", value: 7 },
    { label: "string", value: "admin" }, { label: "array", value: [] }, { label: "object rỗng", value: {} },
    { label: "tên sai kiểu", value: { ...savedUser, fullName: 123 } },
    { label: "quyền dạng chuỗi", value: { ...savedUser, permisions: "9.1" } },
    { label: "quyền có phần tử sai kiểu", value: { ...savedUser, permisions: ["9.1", null] } },
    { label: "username sai kiểu", value: { ...savedUser, username: {} } },
    { label: "roleName sai kiểu", value: { ...savedUser, roleName: {} } },
    { label: "avatar sai kiểu", value: { ...savedUser, avatar: 123 } },
  ])("cache là JSON hợp lệ nhưng $label không được trở thành user đã xác thực", async ({ value }) => {
    seedSession(localStorage, value);
    verify.mockResolvedValueOnce({ valid: true });
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test.each(["9.1", {}, ["9.1", 123]])("verify trả quyền sai dạng %p không được giữ quyền admin cũ", async (permisions) => {
    seedSession();
    verify.mockResolvedValueOnce({ valid: true, permisions } as unknown as VerifyAuthResponse);
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
  });

  test.each([true, false])("login với remember=%p lưu cache UI vào localStorage (không lưu accessToken)", async (remember) => {
    const { result } = renderAuth();
    localStorage.setItem("currentUser", "stale");
    act(() => result.current.login(loginData, remember));
    expect(localStorage.getItem("accessToken")).toBeNull();
    expect(JSON.parse(localStorage.getItem("currentUser")!)).toEqual({ fullName: "Trần Bình", username: "binh@example.test", roleName: "Chỉ xem", avatar: null, permisions: ["2.1"] });
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.isLoading).toBe(false);
  });

  test("login mặc định remember=true và chấp nhận token rỗng khi dùng Cookie", () => {
    const { result } = renderAuth();
    act(() => result.current.login({ token: "", fullName: "", permisions: [] }));
    expect(result.current.user).toEqual({ fullName: "Người dùng", permisions: [] });
    expect(localStorage.getItem("currentUser")).not.toBeNull();
    expect(localStorage.getItem("accessToken")).toBeNull();
  });

  test.each([undefined, null, "9.1", { "9.1": true }, ["9.1", 123]])("login không đưa quyền sai dạng %p vào Context/cache", (permisions) => {
    const { result } = renderAuth();
    act(() => result.current.login({ ...loginData, permisions } as unknown as LoginApiResponse));
    expect(result.current.user?.permisions).toEqual([]);
    expect(JSON.parse(localStorage.getItem("currentUser")!).permisions).toEqual([]);
  });

  test("updateUser gộp patch và lưu vào localStorage dù remember=%p", () => {
    for (const remember of [true, false]) {
      localStorage.clear();
      const { result, unmount } = renderAuth();
      act(() => result.current.login(loginData, remember));
      act(() => {
        result.current.updateUser({ fullName: "Tên mới" });
        result.current.updateUser({ avatar: "/avatars/new.png" });
      });
      expect(result.current.user).toEqual({ fullName: "Tên mới", username: "binh@example.test", roleName: "Chỉ xem", avatar: "/avatars/new.png", permisions: ["2.1"] });
      expect(JSON.parse(localStorage.getItem("currentUser")!)).toEqual(result.current.user);
      unmount();
    }
  });

  test("đồng bộ đăng xuất giữa các tab khi localStorage xóa currentUser", async () => {
    const { result } = renderAuth();
    act(() => result.current.login(loginData, false));
    await fetchCategoryWithCache("clubs", () => Promise.resolve([{ code: "PRIVATE" }]));
    act(() => {
      localStorage.removeItem("currentUser");
      window.dispatchEvent(new StorageEvent("storage", { key: "currentUser", newValue: null, storageArea: localStorage }));
    });
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(getCachedCategoryData("clubs")).toBeNull();
    expect(logoutMock).not.toHaveBeenCalled();
  });

  test("updateUser khi chưa đăng nhập hoặc sau logout không tạo lại phiên", async () => {
    const { result } = renderAuth();
    act(() => result.current.updateUser({ fullName: "Không được lưu" }));
    expect(result.current.user).toBeNull();
    expect(localStorage.getItem("currentUser")).toBeNull();
    act(() => result.current.login(loginData));
    await act(async () => {
      await result.current.logout();
    });
    act(() => result.current.updateUser({ fullName: "Không được lưu" }));
    expect(result.current.user).toBeNull();
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("đổi avatar không kích hoạt lại effect tải profile phụ thuộc updateUser", () => {
    const profileEffect = jest.fn();
    const { result } = renderHook(() => {
      const auth = useAuth();
      const name = auth.user?.fullName;
      const username = auth.user?.username;
      const updateUser = auth.updateUser;
      useEffect(() => { if (username) profileEffect(name, username, updateUser); }, [name, username, updateUser]);
      return auth;
    }, { wrapper: AuthProvider });
    act(() => result.current.login(loginData));
    expect(profileEffect).toHaveBeenCalledTimes(1);
    act(() => result.current.updateUser({ avatar: "/avatars/new.png" }));
    expect(profileEffect).toHaveBeenCalledTimes(1);
    act(() => result.current.updateUser({ fullName: "Tên mới" }));
    expect(profileEffect).toHaveBeenCalledTimes(2);
  });

  test("logout chờ logoutApi xóa cookie rồi mới xóa user ở localStorage và cache danh mục", async () => {
    const logoutDeferred = deferred<void>();
    logoutMock.mockReturnValueOnce(logoutDeferred.promise);
    const { result } = renderAuth();
    act(() => result.current.login(loginData));
    await fetchCategoryWithCache("clubs", () => Promise.resolve([{ code: "PRIVATE" }]));

    let pendingLogout!: Promise<void>;
    act(() => {
      pendingLogout = result.current.logout();
    });
    expect(logoutMock).toHaveBeenCalledTimes(1);
    expect(result.current.isAuthenticated).toBe(true);

    await act(async () => {
      logoutDeferred.resolve();
      await pendingLogout;
    });
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.isLoading).toBe(false);
    expect(localStorage.getItem("currentUser")).toBeNull();
    expect(getCachedCategoryData("clubs")).toBeNull();
  });

  test("logout vẫn xóa sạch phiên cục bộ ngay cả khi logoutApi lỗi", async () => {
    logoutMock.mockRejectedValueOnce(new Error("Network error"));
    const { result } = renderAuth();
    act(() => result.current.login(loginData));
    await act(async () => {
      await expect(result.current.logout()).rejects.toThrow("Network error");
    });
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("notifyUnauthorized tự đăng xuất và chỉ báo lỗi hết phiên 1 lần khi nhiều API trả 401", async () => {
    const toastSpy = jest.spyOn(toast, "error").mockImplementation(() => "");
    const { result } = renderAuth();
    act(() => result.current.login(loginData));
    await fetchCategoryWithCache("clubs", () => Promise.resolve([{ code: "PRIVATE" }]));

    act(() => {
      notifyUnauthorized();
      notifyUnauthorized();
    });
    expect(result.current.user).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(localStorage.getItem("currentUser")).toBeNull();
    expect(getCachedCategoryData("clubs")).toBeNull();
    expect(toastSpy).toHaveBeenCalledTimes(1);
  });

  test("notifyUnauthorized khi chưa đăng nhập không hiển thị toast hết phiên", () => {
    const toastSpy = jest.spyOn(toast, "error").mockImplementation(() => "");
    renderAuth();
    act(() => {
      notifyUnauthorized();
    });
    expect(toastSpy).not.toHaveBeenCalled();
  });

  test("login không được giữ cache Club của tài khoản trước", async () => {
    const { result } = renderAuth();
    await fetchCategoryWithCache("clubs", () => Promise.resolve([{ code: "PRIVATE" }]));
    act(() => result.current.login(loginData));
    expect(getCachedCategoryData("clubs")).toBeNull();
  });

  test("phiên bị verify từ chối cũng phải xóa cache của người dùng cũ", async () => {
    seedSession();
    await fetchCategoryWithCache("clubs", () => Promise.resolve([{ code: "PRIVATE" }]));
    verify.mockResolvedValueOnce(null);
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(getCachedCategoryData("clubs")).toBeNull();
  });

  test.each(["success", "invalid", "error"])("unmount trước verify %s không được ghi/xóa storage hoặc log lỗi muộn", async (outcome) => {
    seedSession();
    const response = deferred<VerifyAuthResponse | null>();
    verify.mockReturnValueOnce(response.promise);
    const { unmount } = renderAuth();
    const signal = verify.mock.calls[0][0];
    unmount();
    await act(async () => {
      if (outcome === "success") response.resolve({ valid: true, fullName: "Dữ liệu muộn", permisions: [] });
      else if (outcome === "invalid") response.resolve(null);
      else response.reject(new TypeError("Lỗi muộn"));
    });
    expect(signal?.aborted).toBe(true);
    expect(JSON.parse(localStorage.getItem("currentUser")!)).toEqual(savedUser);
    expect(console.error).not.toHaveBeenCalled();
  });

  test.each(["success", "invalid", "error"])("login mới chặn verify %s của lần trước", async (outcome) => {
    seedSession();
    const response = deferred<VerifyAuthResponse | null>();
    verify.mockReturnValueOnce(response.promise);
    const { result } = renderAuth();
    const signal = verify.mock.calls[0][0];
    act(() => result.current.login(loginData));
    await act(async () => {
      if (outcome === "success") response.resolve({ valid: true, fullName: "Người cũ", permisions: ["9.1"] });
      else if (outcome === "invalid") response.resolve(null);
      else response.reject(new Error("Lỗi verify cũ"));
    });
    expect(signal?.aborted).toBe(true);
    expect(result.current.user?.username).toBe("binh@example.test");
    expect(result.current.user?.permisions).toEqual(["2.1"]);
    expect(result.current.isAuthenticated).toBe(true);
    expect(console.error).not.toHaveBeenCalled();
  });

  test("logout hủy verify và response cũ không khôi phục phiên", async () => {
    seedSession();
    const response = deferred<VerifyAuthResponse | null>();
    verify.mockReturnValueOnce(response.promise);
    const { result } = renderAuth();
    const signal = verify.mock.calls[0][0];
    await act(async () => {
      await result.current.logout();
    });
    await act(async () => response.resolve({ valid: true, permisions: ["9.1"] }));
    expect(signal?.aborted).toBe(true);
    expect(result.current.user).toBeNull();
    expect(result.current.isLoading).toBe(false);
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("StrictMode: verify null từ lượt đã cleanup không xóa phiên của lượt đang hoạt động", async () => {
    seedSession();
    const oldResponse = deferred<VerifyAuthResponse | null>();
    const currentResponse = deferred<VerifyAuthResponse | null>();
    verify.mockReturnValueOnce(oldResponse.promise).mockReturnValueOnce(currentResponse.promise);
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider, reactStrictMode: true });
    await act(async () => currentResponse.resolve({ valid: true, fullName: "Phiên hiện tại", permisions: ["2.1"] }));
    await act(async () => oldResponse.resolve(null));
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user?.fullName).toBe("Phiên hiện tại");
  });

  test("verify quyền đã bị thu hồi không phục hồi quyền cũ nếu cache user hết quota", async () => {
    seedSession();
    failUserWrites();
    verify.mockResolvedValueOnce({ valid: true, permisions: [] });
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.user?.permisions).toEqual([]);
    expect(result.current.isAuthenticated).toBe(true);
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("updateUser khi cache hết quota vẫn cập nhật RAM, không làm Provider crash", () => {
    const { result } = renderAuth();
    act(() => result.current.login(loginData));
    failUserWrites();
    expect(() => { act(() => result.current.updateUser({ fullName: "Tên mới" })); }).not.toThrow();
    expect(result.current.user?.fullName).toBe("Tên mới");
    expect(result.current.user?.permisions).toEqual(["2.1"]);
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("verify đầy đủ vẫn khôi phục được user đúng khi cache trước đó sai dạng", async () => {
    seedSession(localStorage, { fullName: {}, permisions: "invalid" });
    verify.mockResolvedValueOnce({ valid: true, fullName: "Đúng người", username: "right@example.test", permisions: ["2.1"] });
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.user).toMatchObject({ fullName: "Đúng người", username: "right@example.test", permisions: ["2.1"] });
  });

  test.each(["AbortError", "CancelError"])("hủy verify dạng %s không log lỗi hoặc cấp quyền khi chưa xác thực xong", async (name) => {
    seedSession();
    verify.mockRejectedValueOnce(Object.assign(new Error("Canceled"), { name }));
    const { result } = renderAuth();
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.user).toBeNull();
    expect(console.error).not.toHaveBeenCalled();
  });

  test("chuyển tài khoản trùng tên vẫn kích hoạt lại effect profile của phiên mới", () => {
    const profileEffect = jest.fn();
    const { result } = renderHook(() => {
      const auth = useAuth();
      const name = auth.user?.fullName;
      const username = auth.user?.username;
      const updateUser = auth.updateUser;
      useEffect(() => { if (name) profileEffect(name, username, updateUser); }, [name, username, updateUser]);
      return auth;
    }, { wrapper: AuthProvider });
    act(() => result.current.login({ token: "", fullName: "Tên trùng", permisions: [] }));
    expect(profileEffect).toHaveBeenCalledTimes(1);
    act(() => result.current.login({ token: "", fullName: "Tên trùng", permisions: [] }));
    expect(profileEffect).toHaveBeenCalledTimes(2);
  });

  test("callback updateUser giữ từ phiên cũ không sửa user của tài khoản mới", () => {
    const { result } = renderAuth();
    act(() => result.current.login(loginData));
    const oldUpdate = result.current.updateUser;
    act(() => result.current.login({ ...loginData, fullName: "Người mới", username: "new@example.test" }));
    act(() => oldUpdate({ fullName: "Response profile của người cũ" }));
    expect(result.current.user?.fullName).toBe("Người mới");
    expect(result.current.user?.username).toBe("new@example.test");
    expect(JSON.parse(localStorage.getItem("currentUser")!).fullName).toBe("Người mới");
  });

  test("patch profile được queue trước login mới không ghi đè cache của phiên mới", () => {
    const { result } = renderAuth();
    act(() => result.current.login(loginData));
    act(() => {
      result.current.updateUser({ avatar: "/avatars/old.png" });
      result.current.updateUser({ fullName: "Patch của người cũ" });
      result.current.login({ ...loginData, fullName: "Người mới", username: "new@example.test" });
    });
    expect(result.current.user?.fullName).toBe("Người mới");
    expect(JSON.parse(localStorage.getItem("currentUser")!).fullName).toBe("Người mới");
  });
});
