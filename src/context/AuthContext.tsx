import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  AuthContextType,
  CurrentUser,
  LoginApiResponse,
} from "../types/auth";
import authApi, { logoutApi } from "../services/apiAuth";
import { isAbortError, setUnauthorizedHandler } from "../services/apiHelper";
import { clearCategoryCache } from "../services/categoryCache";
import { toast } from "../utils/toast";

// Chỉ chấp nhận danh sách mã quyền dạng chuỗi.
const isPermissionList = (value: unknown): value is string[] =>
  Array.isArray(value) &&
  value.every((permission) => typeof permission === "string");

// Kiểm tra dữ liệu user trước khi đưa vào Context hoặc cache.
const isCurrentUser = (value: unknown): value is CurrentUser => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.fullName === "string" &&
    isPermissionList(record.permisions) &&
    (record.username === undefined || typeof record.username === "string") &&
    (record.roleName === undefined || typeof record.roleName === "string") &&
    (record.avatar === undefined ||
      record.avatar === null ||
      typeof record.avatar === "string") &&
    (record.canCheckIn === undefined || typeof record.canCheckIn === "boolean")
  );
};

// Đọc user cache hợp lệ từ localStorage để dùng chung khi F5/mở tab mới.
const getSavedUser = (): CurrentUser | null => {
  const savedUser = localStorage.getItem("currentUser");
  if (!savedUser) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(savedUser);
    if (isCurrentUser(parsed)) return parsed;
  } catch {
    // JSON hỏng được xóa bên dưới.
  }
  localStorage.removeItem("currentUser");
  return null;
};

// Xóa user cache và danh mục của phiên đăng nhập.
const clearAuthSession = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("currentUser");
  clearCategoryCache();
};

// Cache user vào localStorage để đồng bộ giữa các tab (token bảo mật nằm ở HttpOnly Cookie).
const saveUser = (user: CurrentUser) => {
  try {
    localStorage.setItem("currentUser", JSON.stringify(user));
  } catch (error) {
    localStorage.removeItem("currentUser");
    console.error("Không thể lưu thông tin phiên đăng nhập:", error);
  }
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Provider quản lý phiên đăng nhập qua HttpOnly Cookie và chờ xác thực xong trước khi vào trang.
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionEpoch, setSessionEpoch] = useState<number>(0);
  const sessionEpochRef = useRef<number>(0);
  const hasActiveSessionRef = useRef<boolean>(false);
  const verifyController = useRef<AbortController | null>(null);

  const invalidatePendingSession = useCallback(() => {
    verifyController.current?.abort();
    sessionEpochRef.current += 1;
    setSessionEpoch(sessionEpochRef.current);
    hasActiveSessionRef.current = false;
    setIsLoading(false);
    return sessionEpochRef.current;
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    verifyController.current = controller;
    const startedEpoch = sessionEpochRef.current;
    let isMounted = true;
    // Xác thực lại phiên HttpOnly Cookie với máy chủ trước khi cấp quyền hiển thị giao diện.
    const verifySession = async () => {
      try {
        const authData = await authApi(controller.signal);
        if (
          !isMounted ||
          controller.signal.aborted ||
          sessionEpochRef.current !== startedEpoch
        ) {
          return;
        }
        if (!authData) {
          const hadCachedSession = Boolean(localStorage.getItem("currentUser"));
          clearAuthSession();
          hasActiveSessionRef.current = false;
          if (isMounted) {
            setUser(null);
            if (hadCachedSession) {
              toast.error(
                "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
              );
            }
          }
          return;
        }
        if (
          authData.permisions != null &&
          !isPermissionList(authData.permisions)
        ) {
          clearAuthSession();
          hasActiveSessionRef.current = false;
          if (isMounted) setUser(null);
          return;
        }
        if (isPermissionList(authData.permisions)) {
          const savedUser = getSavedUser();
          const verifiedAvatar = authData.avatarUrl;
          const resolvedCanCheckIn =
            typeof authData.canCheckIn === "boolean"
              ? authData.canCheckIn
              : savedUser?.canCheckIn;
          const updatedUser: CurrentUser = {
            fullName: authData.fullName || savedUser?.fullName || "Người dùng",
            username: authData.username || savedUser?.username,
            roleName: authData.roleName || savedUser?.roleName,
            avatar:
              verifiedAvatar !== undefined
                ? verifiedAvatar
                : savedUser?.avatar,
            ...(resolvedCanCheckIn !== undefined
              ? { canCheckIn: resolvedCanCheckIn }
              : {}),
            permisions: authData.permisions,
          };
          if (!isCurrentUser(updatedUser)) {
            clearAuthSession();
            hasActiveSessionRef.current = false;
            if (isMounted) setUser(null);
            return;
          }
          saveUser(updatedUser);
          hasActiveSessionRef.current = true;
          if (isMounted) {
            setUser(updatedUser);
          }
          return;
        }
        const savedUser = getSavedUser();
        if (!savedUser) {
          clearAuthSession();
          hasActiveSessionRef.current = false;
          if (isMounted) setUser(null);
          return;
        }
        const mergedUser: CurrentUser = {
          ...savedUser,
          fullName: authData.fullName || savedUser.fullName,
          username: authData.username || savedUser.username,
          roleName: authData.roleName || savedUser.roleName,
          ...(typeof authData.canCheckIn === "boolean"
            ? { canCheckIn: authData.canCheckIn }
            : {}),
          avatar:
            authData.avatarUrl !== undefined
              ? authData.avatarUrl
              : savedUser.avatar,
        };
        saveUser(mergedUser);
        hasActiveSessionRef.current = true;
        if (isMounted) {
          setUser(mergedUser);
        }
      } catch (error) {
        if (
          !isMounted ||
          controller.signal.aborted ||
          isAbortError(error) ||
          sessionEpochRef.current !== startedEpoch
        ) {
          return;
        }
        console.error("Không thể xác thực phiên đăng nhập:", error);
        const savedUser = getSavedUser();
        if (!savedUser) clearAuthSession();
        hasActiveSessionRef.current = Boolean(savedUser);
        if (isMounted) {
          setUser(savedUser);
        }
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };
    verifySession();
    return () => {
      isMounted = false;
      controller.abort();
      if (verifyController.current === controller)
        verifyController.current = null;
    };
  }, []);

  // Tự động đăng xuất khi bất kỳ API nào trả 401 trong lúc đang có phiên hoạt động.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!hasActiveSessionRef.current) return;
      invalidatePendingSession();
      clearAuthSession();
      setUser(null);
      toast.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
    });
    return () => setUnauthorizedHandler(null);
  }, [invalidatePendingSession]);

  // Đồng bộ đăng xuất hoặc cập nhật thông tin người dùng giữa các tab cùng trình duyệt.
  useEffect(() => {
    const handleStorageChange = (event: StorageEvent) => {
      if (event.storageArea && event.storageArea !== localStorage) return;
      if (event.key !== null && event.key !== "currentUser") return;

      if (event.key === null || event.newValue === null) {
        invalidatePendingSession();
        clearCategoryCache();
        setUser(null);
        return;
      }

      try {
        const parsed: unknown = JSON.parse(event.newValue);
        if (isCurrentUser(parsed)) {
          hasActiveSessionRef.current = true;
          setUser(parsed);
        }
      } catch {
        // Bỏ qua giá trị storage không hợp lệ từ bên ngoài.
      }
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [invalidatePendingSession]);

  // Lưu thông tin hiển thị phiên đăng nhập vào localStorage để dùng chung khi F5/mở tab mới (token nằm ở HttpOnly Cookie).
  const login = (authData: LoginApiResponse, _remember = true) => {
    const { fullName, username, roleName, avatar, canCheckIn, permisions } =
      authData;
    const newUser: CurrentUser = {
      fullName: fullName || "Người dùng",
      ...(username ? { username } : {}),
      ...(roleName ? { roleName } : {}),
      ...(avatar !== undefined ? { avatar } : {}),
      ...(typeof canCheckIn === "boolean" ? { canCheckIn } : {}),
      permisions: isPermissionList(permisions) ? permisions : [],
    };
    if (!isCurrentUser(newUser)) {
      throw new Error("Thông tin đăng nhập không hợp lệ.");
    }
    invalidatePendingSession();
    setUser(null);
    clearAuthSession();
    saveUser(newUser);
    hasActiveSessionRef.current = true;
    setUser(newUser);
  };

  // Cập nhật Profile trong đúng phiên hiện tại; bỏ qua callback từ phiên đã đăng xuất/đổi tài khoản.
  const updateUser = useCallback(
    (partial: Partial<CurrentUser>) => {
      const capturedEpoch = sessionEpoch;
      setUser((current) => {
        if (!current || sessionEpochRef.current !== capturedEpoch) {
          return current;
        }
        const next = { ...current, ...partial };
        saveUser(next);
        return next;
      });
    },
    [sessionEpoch]
  );

  // Chờ BE xóa HttpOnly Cookie rồi dọn sạch phiên ở client; lỗi mạng vẫn đảm bảo thoát phiên cục bộ.
  const logout = async () => {
    const logoutEpoch = invalidatePendingSession();
    try {
      await logoutApi();
    } finally {
      if (sessionEpochRef.current === logoutEpoch) {
        clearAuthSession();
        setUser(null);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Hook truy cập thông tin phiên đăng nhập.
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth phải được sử dụng bên trong AuthProvider");
  }
  return context;
};
