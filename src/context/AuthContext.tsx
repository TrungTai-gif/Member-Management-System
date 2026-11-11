import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import type {
  AuthContextType,
  CurrentUser,
  LoginApiResponse,
} from "../types/auth";
import authApi from "../services/apiAuth";

// Đọc thông tin người dùng đã lưu trong localStorage.
const getSavedUser = (): CurrentUser | null => {
  const savedUser = localStorage.getItem("currentUser");
  if (!savedUser) {
    return null;
  }
  try {
    return JSON.parse(savedUser) as CurrentUser;
  } catch {
    localStorage.removeItem("currentUser");
    return null;
  }
};

// Xóa toàn bộ dữ liệu phiên đăng nhập khỏi localStorage.
const clearAuthStorage = () => {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("currentUser");
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Provider quản lý phiên đăng nhập và chờ xác thực token xong trước khi vào trang.
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(() =>
    Boolean(localStorage.getItem("accessToken"))
  );

  useEffect(() => {
    const controller = new AbortController();
    let isMounted = true;
    // Xác thực lại token với máy chủ trước khi cấp quyền hiển thị giao diện.
    const verifyToken = async () => {
      const token = localStorage.getItem("accessToken");
      if (!token) {
        clearAuthStorage();
        if (isMounted) {
          setUser(null);
          setIsLoading(false);
        }
        return;
      }
      try {
        const authData = await authApi(controller.signal);
        if (localStorage.getItem("accessToken") !== token) {
          return;
        }
        if (!authData) {
          clearAuthStorage();
          if (isMounted) {
            setUser(null);
          }
          return;
        }
        if (Array.isArray(authData.permisions)) {
          const savedUser = getSavedUser();
          const updatedUser: CurrentUser = {
            fullName: authData.fullName || savedUser?.fullName || "Người dùng",
            permisions: authData.permisions,
          };
          localStorage.setItem("currentUser", JSON.stringify(updatedUser));
          if (isMounted) {
            setUser(updatedUser);
          }
          return;
        }
        const savedUser = getSavedUser();
        if (!savedUser) {
          clearAuthStorage();
        }
        if (isMounted) {
          setUser(savedUser);
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        console.error("Không thể xác thực token:", error);
        if (localStorage.getItem("accessToken") !== token) {
          return;
        }
        const savedUser = getSavedUser();
        if (isMounted) {
          setUser(savedUser);
        }
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    };
    verifyToken();
    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  // Lưu thông tin phiên đăng nhập và quyền hạn vào localStorage.
  const login = (authData: LoginApiResponse) => {
    const { token, fullName, permisions } = authData;
    const newUser: CurrentUser = {
      fullName: fullName || "Người dùng",
      permisions: permisions || [],
    };
    localStorage.setItem("accessToken", token);
    localStorage.setItem("currentUser", JSON.stringify(newUser));
    setUser(newUser);
    setIsLoading(false);
  };

  // Xóa dữ liệu phiên đăng nhập và đăng xuất người dùng.
  const logout = () => {
    clearAuthStorage();
    setUser(null);
    setIsLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isLoading,
        login,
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
