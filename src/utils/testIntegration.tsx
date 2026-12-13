import { render } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import {
  createMemoryRouter,
  RouterProvider,
  type RouteObject,
} from "react-router";
import ProtectedRoute from "../components/Guard/ProtectedRoute";
import ToastContainer from "../components/ToastContainer/ToastContainer";
import { AuthProvider } from "../context/AuthContext";
import { ThemeProvider } from "../context/ThemeContext";
import MainScreen from "../layouts/MainScreen/MainScreen";
import { server } from "../mocks/server";
import { clearCategoryCache } from "../services/categoryCache";
import type { CurrentUser } from "../types/auth";

// Khởi chạy MSW server cho từng file integration test và dọn sạch trạng thái sau mỗi test case.
export const setupMswServer = () => {
  beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
  afterEach(() => {
    server.resetHandlers();
    localStorage.clear();
    sessionStorage.clear();
    clearCategoryCache();
    document.documentElement.removeAttribute("data-theme");
  });
  afterAll(() => server.close());
  return server;
};

// Chỉ ghi cache UI vào localStorage (dùng khi test tự mock API /api/Authenticate/verify riêng).
export const seedAuthenticatedUser = (user: CurrentUser) => {
  localStorage.setItem("currentUser", JSON.stringify(user));
};

// Giả lập phiên đã đăng nhập hợp lệ trong JSDOM (vừa ghi localStorage vừa mock /verify trả status: true).
export const mockValidSession = (user: CurrentUser) => {
  seedAuthenticatedUser(user);
  server.use(
    http.get("/api/Authenticate/verify", () =>
      HttpResponse.json({ status: true }),
    ),
  );
};

// Mount AuthProvider, Router và ToastContainer cho các luồng tùy chỉnh (Login, ForgotPassword, Guard...).
export const mountIntegrationRoutes = (
  routes: RouteObject[],
  initialEntries: string[] = ["/"],
) => {
  const router = createMemoryRouter(routes, { initialEntries });
  const utils = render(
    <ThemeProvider>
      <AuthProvider>
        <RouterProvider router={router} />
        <ToastContainer />
      </AuthProvider>
    </ThemeProvider>,
  );
  return { ...utils, router };
};

// Mount các page nghiệp vụ bên trong MainScreen thật (có sẵn Sidebar, Header, ActionButton và outletContext).
export const mountMainLayoutRoutes = (
  children: RouteObject[],
  initialEntries: string[] = ["/"],
  user?: CurrentUser,
) => {
  if (user) {
    mockValidSession(user);
  }
  return mountIntegrationRoutes(
    [
      {
        path: "/",
        element: (
          <ProtectedRoute>
            <MainScreen />
          </ProtectedRoute>
        ),
        children,
      },
      { path: "/login", element: <div>Trang đăng nhập</div> },
      { path: "/403", element: <div>Trang không có quyền</div> },
    ],
    initialEntries,
  );
};
