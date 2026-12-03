import { renderHook } from "@testing-library/react";
import { usePermission } from "../usePermission";
import { useAuth } from "../../context/AuthContext";
import type { AuthContextType, CurrentUser } from "../../types/auth";

jest.mock("../../context/AuthContext", () => ({ useAuth: jest.fn() }));
const auth = useAuth as jest.MockedFunction<typeof useAuth>;
const originalEnvironment = process.env;
const user: CurrentUser = { fullName: "Người kiểm thử", permisions: ["9.1", "9.3", "10.1"] };

// Điều khiển dữ liệu Context; mọi hàm kiểm tra quyền vẫn chạy source thật.
function authState(overrides: Partial<AuthContextType> = {}): AuthContextType {
  return {
    user, isLoading: false, isAuthenticated: true,
    login: jest.fn(), logout: jest.fn(), updateUser: jest.fn(), ...overrides,
  };
}

describe("usePermission — quyền chính xác và giới hạn bypass", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    process.env = { ...originalEnvironment, NODE_ENV: "test", REACT_APP_BYPASS_PERMISSION: "false" };
    auth.mockReturnValue(authState());
  });
  afterEach(() => { process.env = originalEnvironment; });

  test("chỉ cấp đúng mã quyền, không khớp tiền tố hoặc một phần chuỗi", () => {
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission("9.1")).toBe(true);
    for (const code of ["9", "9.2", "9.10", "19.1", "", " 9.1"]) {
      expect(result.current.hasPermission(code)).toBe(false);
    }
    expect(result.current.permisions).toEqual(["9.1", "9.3", "10.1"]);
  });

  test("any cần ít nhất một quyền còn all cần đủ các quyền", () => {
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasAnyPermission(["9.2", "9.3"])).toBe(true);
    expect(result.current.hasAnyPermission(["9.2", "22.2"])).toBe(false);
    expect(result.current.hasAllPermissions(["9.1", "9.3"])).toBe(true);
    expect(result.current.hasAllPermissions(["9.1", "9.2"])).toBe(false);
    expect(result.current.hasAllPermissions(["9.1", "9.1"])).toBe(true);
  });

  test("mảng điều kiện rỗng giữ nghĩa every/some; không tự cấp quyền cụ thể", () => {
    auth.mockReturnValue(authState({ user: null, isAuthenticated: false }));
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasAnyPermission([])).toBe(false);
    expect(result.current.hasAllPermissions([])).toBe(true);
    expect(result.current.hasPermission("9.1")).toBe(false);
  });

  test.each([null, { fullName: "Chưa có quyền", permisions: [] }])("phiên không có quyền không được mở chức năng: %p", (sessionUser) => {
    auth.mockReturnValue(authState({ user: sessionUser }));
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission("9.1")).toBe(false);
    expect(result.current.hasAnyPermission(["9.1", "9.3"])).toBe(false);
    expect(result.current.hasAllPermissions(["9.1"])).toBe(false);
  });

  test("đăng nhập/đổi quyền/đăng xuất phản ánh ngay sau rerender", () => {
    const { result, rerender } = renderHook(() => usePermission());
    expect(result.current.hasPermission("9.3")).toBe(true);
    auth.mockReturnValue(authState({ user: { ...user, permisions: ["9.1"] } }));
    rerender();
    expect(result.current.hasPermission("9.3")).toBe(false);
    auth.mockReturnValue(authState({ user: null, isAuthenticated: false }));
    rerender();
    expect(result.current.hasPermission("9.1")).toBe(false);
    expect(result.current.permisions).toEqual([]);
  });

  test("truyền loading từ Context để router có thể chờ xác thực", () => {
    auth.mockReturnValue(authState({ user: null, isLoading: true }));
    const { result, rerender } = renderHook(() => usePermission());
    expect(result.current.isLoading).toBe(true);
    expect(result.current.hasPermission("9.1")).toBe(false);
    auth.mockReturnValue(authState({ isLoading: false }));
    rerender();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.hasPermission("9.1")).toBe(true);
  });

  test.each(["production", "test"] as const)("bypass=true ở %s vẫn phải kiểm tra quyền thật", (environment) => {
    process.env = { ...process.env, NODE_ENV: environment, REACT_APP_BYPASS_PERMISSION: "true" };
    auth.mockReturnValue(authState({ user: null }));
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission("9.3")).toBe(false);
    expect(result.current.hasAnyPermission(["9.3"])).toBe(false);
    expect(result.current.hasAllPermissions(["9.3"])).toBe(false);
  });

  test("chỉ development và đúng chuỗi true mới bật bypass", () => {
    process.env = { ...process.env, NODE_ENV: "development", REACT_APP_BYPASS_PERMISSION: "true" };
    auth.mockReturnValue(authState({ user: null }));
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission("9.3")).toBe(true);
    expect(result.current.hasAnyPermission(["9.3"])).toBe(true);
    expect(result.current.hasAllPermissions(["9.3"])).toBe(true);
  });

  test.each([undefined, "false", "TRUE", "1", " true "])("development không hiểu nhầm cờ %p thành true", (flag) => {
    process.env = { ...process.env, NODE_ENV: "development", REACT_APP_BYPASS_PERMISSION: flag };
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission("9.2")).toBe(false);
  });

  test.each([undefined, null, "9.1,9.3", { "9.1": true }, 123])("permissions sai dạng %p phải từ chối quyền, không crash hoặc khớp chuỗi", (permissions) => {
    auth.mockReturnValue(authState({ user: { ...user, permisions: permissions } as unknown as CurrentUser }));
    const { result } = renderHook(() => usePermission());
    expect(result.current.hasPermission("9.1")).toBe(false);
    expect(result.current.hasAnyPermission(["9.1"])).toBe(false);
    expect(result.current.hasAllPermissions(["9.1"])).toBe(false);
    expect(result.current.permisions).toEqual([]);
  });

  test("không sửa mảng quyền của Context khi kiểm tra", () => {
    const permissions = Object.freeze(["9.1", "9.3"]);
    auth.mockReturnValue(authState({ user: { ...user, permisions: permissions as unknown as string[] } }));
    const { result } = renderHook(() => usePermission());
    result.current.hasAllPermissions(["9.3", "9.1"]);
    expect(permissions).toEqual(["9.1", "9.3"]);
  });
});
