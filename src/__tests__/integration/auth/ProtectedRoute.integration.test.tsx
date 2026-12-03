import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import type { ComponentProps } from "react";
import ProtectedRoute from "../../../components/Guard/ProtectedRoute";
import { useAuth } from "../../../context/AuthContext";
import { initialAdminAccounts } from "../../../mocks/data/adminAccount.mock";
import { server } from "../../../mocks/server";
import Forbidden from "../../../pages/Forbidden/Forbidden";
import { getMyProfile } from "../../../services/apiAuth";
import {
  mountIntegrationRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));

setupMswServer();

afterEach(() => {
  jest.restoreAllMocks();
});

const ADMIN = initialAdminAccounts[0];
const VERIFY_PATH = "/api/Authenticate/verify";
const GUARDED_CONTENT = "Nội dung bảo vệ";
const LOGIN_PAGE = "Trang đăng nhập";
const SESSION_EXPIRED = "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.";

type GuardProps = Omit<ComponentProps<typeof ProtectedRoute>, "children">;

const verifyResponse = (permisions: string[]) =>
  HttpResponse.json({
    valid: true,
    username: ADMIN.userName,
    fullName: ADMIN.fullName,
    permisions,
  });

const mockSession = (permisions: string[]) =>
  server.use(http.get(VERIFY_PATH, () => verifyResponse(permisions)));

const SessionPanel = () => {
  const { logout } = useAuth();
  return (
    <>
      <p>{GUARDED_CONTENT}</p>
      <button type="button" onClick={() => void logout()}>
        Đăng xuất
      </button>
      <button
        type="button"
        onClick={() => getMyProfile(ADMIN.userName).catch(() => undefined)}
      >
        Tải hồ sơ
      </button>
    </>
  );
};

const setupGuarded = (guard: GuardProps = {}) =>
  mountIntegrationRoutes(
    [
      {
        path: "/guarded",
        element: (
          <ProtectedRoute {...guard}>
            <SessionPanel />
          </ProtectedRoute>
        ),
      },
      { path: "/login", element: <p>{LOGIN_PAGE}</p> },
      { path: "/403", element: <Forbidden /> },
      { path: "/", element: <p>Trang chủ</p> },
    ],
    ["/guarded"],
  );

const dispatchStorageEvent = (newValue: string | null) =>
  act(() => {
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "currentUser",
        newValue,
        storageArea: localStorage,
      }),
    );
  });

describe("ProtectedRoute: xác thực phiên", () => {
  test("đang xác thực thì hiện màn chờ, không lộ nội dung và chưa chuyển trang", async () => {
    server.use(
      http.get(VERIFY_PATH, async () => {
        await delay(300);
        return verifyResponse([]);
      }),
    );
    const { router } = setupGuarded();

    expect(
      screen.getByLabelText("Đang xác thực phiên đăng nhập"),
    ).toBeVisible();
    expect(screen.queryByText(GUARDED_CONTENT)).not.toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/guarded");

    expect(await screen.findByText(GUARDED_CONTENT)).toBeVisible();
    expect(
      screen.queryByLabelText("Đang xác thực phiên đăng nhập"),
    ).not.toBeInTheDocument();
  });

  test("chưa đăng nhập (verify trả 401) bị chuyển sang /login bằng replace", async () => {
    const { router } = setupGuarded();

    expect(await screen.findByText(LOGIN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
    expect(router.state.historyAction).toBe("REPLACE");
    expect(screen.queryByText(GUARDED_CONTENT)).not.toBeInTheDocument();
  });

  test("cache currentUser giả không đủ để vào trang khi verify trả 401", async () => {
    localStorage.setItem(
      "currentUser",
      JSON.stringify({ fullName: "Giả mạo", permisions: ["1.1"] }),
    );
    setupGuarded();

    expect(await screen.findByText(LOGIN_PAGE)).toBeVisible();
    expect(screen.queryByText(GUARDED_CONTENT)).not.toBeInTheDocument();
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test.each<[string, () => Response]>([
    [
      "verify trả 200 nhưng valid=false",
      () => HttpResponse.json({ valid: false }),
    ],
    ["verify trả 403", () => new HttpResponse(null, { status: 403 })],
  ])("%s thì bị chuyển sang /login", async (_name, resolver) => {
    server.use(http.get(VERIFY_PATH, resolver));
    const { router } = setupGuarded();

    expect(await screen.findByText(LOGIN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
    expect(screen.queryByText(GUARDED_CONTENT)).not.toBeInTheDocument();
  });

  test("phiên hợp lệ và route không yêu cầu quyền thì hiện nội dung", async () => {
    mockSession([]);
    const { router } = setupGuarded();

    expect(await screen.findByText(GUARDED_CONTENT)).toBeVisible();
    expect(router.state.location.pathname).toBe("/guarded");
  });

  test("máy chủ xác thực lỗi 500 và không có cache thì bị chuyển sang /login", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    server.use(
      http.get(VERIFY_PATH, () =>
        HttpResponse.json({ message: "Internal error" }, { status: 500 }),
      ),
    );
    setupGuarded();

    expect(await screen.findByText(LOGIN_PAGE)).toBeVisible();
    expect(screen.queryByText(GUARDED_CONTENT)).not.toBeInTheDocument();
  });

  test("máy chủ xác thực lỗi 500 thì dùng cache currentUser hợp lệ để vào trang", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    localStorage.setItem(
      "currentUser",
      JSON.stringify({ fullName: ADMIN.fullName, permisions: ["1.1"] }),
    );
    server.use(
      http.get(VERIFY_PATH, () =>
        HttpResponse.json({ message: "Internal error" }, { status: 500 }),
      ),
    );
    const { router } = setupGuarded();

    expect(await screen.findByText(GUARDED_CONTENT)).toBeVisible();
    expect(router.state.location.pathname).toBe("/guarded");
  });

  test("máy chủ xác thực lỗi 500 vẫn kiểm tra quyền theo cache, thiếu quyền thì sang /403", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    localStorage.setItem(
      "currentUser",
      JSON.stringify({ fullName: ADMIN.fullName, permisions: ["1.1"] }),
    );
    server.use(
      http.get(VERIFY_PATH, () =>
        HttpResponse.json({ message: "Internal error" }, { status: 500 }),
      ),
    );
    const { router } = setupGuarded({ permision: "9.1" });

    expect(
      await screen.findByRole("heading", { name: "Truy cập bị từ chối" }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
    expect(screen.queryByText(GUARDED_CONTENT)).not.toBeInTheDocument();
  });
});

describe("ProtectedRoute: phân quyền theo route", () => {
  test.each<[string, GuardProps, string[]]>([
    ["permision khớp", { permision: "9.1" }, ["9.1"]],
    ["permision khớp trong nhiều quyền", { permision: "9.1" }, ["1.1", "9.1"]],
    [
      "anyPermisions khớp một trong các quyền",
      { anyPermisions: ["3.1", "4.1"] },
      ["4.1"],
    ],
    [
      "allPermisions có đủ quyền",
      { allPermisions: ["2.1", "2.4"] },
      ["2.1", "2.4"],
    ],
  ])("%s thì hiện nội dung", async (_name, guard, permisions) => {
    mockSession(permisions);
    const { router } = setupGuarded(guard);

    expect(await screen.findByText(GUARDED_CONTENT)).toBeVisible();
    expect(router.state.location.pathname).toBe("/guarded");
  });

  test.each<[string, GuardProps, string[]]>([
    ["permision khác quyền của phiên", { permision: "9.1" }, ["9.3"]],
    ["phiên không có quyền nào", { permision: "9.1" }, []],
    [
      "mã quyền chỉ khớp một phần (1.1 không cấp 11.1)",
      { permision: "11.1" },
      ["1.1"],
    ],
    [
      "anyPermisions không khớp quyền nào",
      { anyPermisions: ["3.1", "4.1"] },
      ["9.1"],
    ],
    [
      "allPermisions thiếu một quyền",
      { allPermisions: ["2.1", "2.4"] },
      ["2.4"],
    ],
  ])(
    "%s thì chuyển sang /403 bằng replace",
    async (_name, guard, permisions) => {
      mockSession(permisions);
      const { router } = setupGuarded(guard);

      expect(
        await screen.findByRole("heading", { name: "Truy cập bị từ chối" }),
      ).toBeVisible();
      expect(router.state.location.pathname).toBe("/403");
      expect(router.state.historyAction).toBe("REPLACE");
      expect(screen.queryByText(GUARDED_CONTENT)).not.toBeInTheDocument();
    },
  );

  test("trang 403: Về trang chủ chuyển sang /", async () => {
    mockSession([]);
    const { router } = setupGuarded({ permision: "9.1" });
    await screen.findByRole("heading", { name: "Truy cập bị từ chối" });

    userEvent.click(screen.getByRole("button", { name: "Về trang chủ" }));

    expect(await screen.findByText("Trang chủ")).toBeVisible();
    expect(router.state.location.pathname).toBe("/");
  });
});

describe("ProtectedRoute: phiên thay đổi khi đang ở trang", () => {
  test("đăng xuất chuyển về /login và xóa currentUser", async () => {
    mockSession(["1.1"]);
    const { router } = setupGuarded();
    await screen.findByText(GUARDED_CONTENT);
    expect(localStorage.getItem("currentUser")).not.toBeNull();

    userEvent.click(screen.getByRole("button", { name: "Đăng xuất" }));

    expect(await screen.findByText(LOGIN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
    expect(localStorage.getItem("currentUser")).toBeNull();
    expect(screen.queryByText(GUARDED_CONTENT)).not.toBeInTheDocument();
  });

  test("API trả 401 giữa phiên thì báo hết hạn, xóa currentUser và về /login", async () => {
    mockSession(["1.1"]);
    server.use(
      http.get(
        "/api/AdminAccount/byusername/:userName",
        () => new HttpResponse(null, { status: 401 }),
      ),
    );
    const { router } = setupGuarded();
    await screen.findByText(GUARDED_CONTENT);

    userEvent.click(screen.getByRole("button", { name: "Tải hồ sơ" }));

    expect(await screen.findByText(LOGIN_PAGE)).toBeVisible();
    expect(await screen.findByText(SESSION_EXPIRED)).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("tab khác đăng xuất thì tab này bị đưa về /login", async () => {
    mockSession(["1.1"]);
    const { router } = setupGuarded();
    await screen.findByText(GUARDED_CONTENT);

    dispatchStorageEvent(null);

    expect(await screen.findByText(LOGIN_PAGE)).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
  });

  test("tab khác thu hẹp quyền thì trang đang mở bị chuyển sang /403", async () => {
    mockSession(["9.1"]);
    const { router } = setupGuarded({ permision: "9.1" });
    await screen.findByText(GUARDED_CONTENT);

    dispatchStorageEvent(
      JSON.stringify({ fullName: ADMIN.fullName, permisions: ["1.1"] }),
    );

    expect(
      await screen.findByRole("heading", { name: "Truy cập bị từ chối" }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe("/403");
  });
});
