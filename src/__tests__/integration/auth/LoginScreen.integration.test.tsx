import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { cookieStore } from "msw/lib/core/utils/cookieStore";
import ProtectedRoute from "../../../components/Guard/ProtectedRoute";
import { initialAdminAccounts } from "../../../mocks/data/adminAccount.mock";
import { initialRoles } from "../../../mocks/data/role.mock";
import { server } from "../../../mocks/server";
import {
  mountIntegrationRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";
import LoginScreen from "../../../layouts/LoginScreen/LoginScreen";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));

setupMswServer();

const ADMIN = initialAdminAccounts[0];
const ACCOUNTING = initialAdminAccounts[3];
const INACTIVE = initialAdminAccounts[4];
const WRONG_CREDENTIALS = "Tên đăng nhập hoặc mật khẩu không chính xác.";
const MISSING_FIELDS = "Vui lòng nhập tên đăng nhập và mật khẩu.";
const SERVER_DOWN = "Không thể kết nối máy chủ. Vui lòng thử lại sau.";

const setupLogin = (initialEntries: string[] = ["/login"]) =>
  mountIntegrationRoutes(
    [
      { path: "/login", element: <LoginScreen /> },
      { path: "/forgot-password", element: <p>Trang quên mật khẩu</p> },
      {
        path: "/",
        element: (
          <ProtectedRoute>
            <p>Trang chủ</p>
          </ProtectedRoute>
        ),
      },
    ],
    initialEntries,
  );

const setupLoginForm = async (initialEntries: string[] = ["/login"]) => {
  const utils = setupLogin(initialEntries);
  await screen.findByPlaceholderText("Tên đăng nhập");
  return utils;
};

const trackAuthRequests = () => {
  const bodies: Array<Record<string, unknown>> = [];
  server.events.on("request:start", async ({ request }) => {
    const { pathname } = new URL(request.url);
    if (request.method === "POST" && pathname === "/api/Authenticate") {
      bodies.push(await request.clone().json());
    }
  });
  return bodies;
};

const typeCredentials = (email: string, password: string) => {
  if (email)
    userEvent.type(screen.getByPlaceholderText("Tên đăng nhập"), email);
  if (password)
    userEvent.type(screen.getByPlaceholderText("Mật khẩu"), password);
};

const submit = () =>
  userEvent.click(screen.getByRole("button", { name: "Đăng nhập" }));

const loginAs = (email: string, password: string) => {
  typeCredentials(email, password);
  submit();
};

const readStoredUser = (storage: Storage) => {
  const raw = storage.getItem("currentUser");
  return raw ? JSON.parse(raw) : null;
};

// Cookie phiên do msw giữ riêng, localStorage.clear() của helper không xóa được nên cho hết hạn bằng Max-Age=0.
afterEach(async () => {
  await cookieStore.setCookie(
    "alta_access_token=; Path=/; Max-Age=0",
    window.location.origin,
  );
  server.events.removeAllListeners();
  jest.restoreAllMocks();
});

describe("Đăng nhập: điều hướng và phiên hiện có", () => {
  test("người chưa đăng nhập vào trang chủ bị chuyển sang /login bằng replace", async () => {
    const { router } = setupLogin(["/"]);

    expect(
      await screen.findByRole("heading", { name: "Đăng nhập" }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
    expect(router.state.historyAction).toBe("REPLACE");
    expect(screen.queryByText("Trang chủ")).not.toBeInTheDocument();
  });

  test("phiên cookie còn hợp lệ thì vào /login sẽ được đưa về trang chủ", async () => {
    server.use(
      http.get("/api/Authenticate/verify", () =>
        HttpResponse.json({
          valid: true,
          username: ADMIN.userName,
          fullName: ADMIN.fullName,
          permisions: ["1.1"],
        }),
      ),
    );
    const { router } = setupLogin(["/login"]);

    expect(await screen.findByText("Trang chủ")).toBeVisible();
    expect(router.state.location.pathname).toBe("/");
  });

  test("cache currentUser trong storage không đủ để coi là đã đăng nhập khi máy chủ trả 401", async () => {
    localStorage.setItem(
      "currentUser",
      JSON.stringify({ fullName: "Giả mạo", permisions: ["1.1"] }),
    );
    const { router } = setupLogin(["/"]);

    expect(
      await screen.findByRole("heading", { name: "Đăng nhập" }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("liên kết Quên mật khẩu chuyển sang /forgot-password", async () => {
    const { router } = await setupLoginForm();

    userEvent.click(screen.getByRole("link", { name: "Quên mật khẩu?" }));

    expect(await screen.findByText("Trang quên mật khẩu")).toBeVisible();
    expect(router.state.location.pathname).toBe("/forgot-password");
  });
});

describe("Đăng nhập: kiểm tra dữ liệu nhập", () => {
  test("gửi form trống hiện lỗi và không gọi API", async () => {
    const requests = trackAuthRequests();
    await setupLoginForm();

    submit();

    expect(await screen.findByRole("alert")).toHaveTextContent(MISSING_FIELDS);
    expect(requests).toHaveLength(0);
  });

  test("thiếu mật khẩu thì không gọi API", async () => {
    const requests = trackAuthRequests();
    await setupLoginForm();

    loginAs(ADMIN.userName, "");

    expect(await screen.findByRole("alert")).toHaveTextContent(MISSING_FIELDS);
    expect(requests).toHaveLength(0);
  });

  test("thông báo lỗi cũ biến mất khi gửi lại với dữ liệu hợp lệ", async () => {
    await setupLoginForm();

    loginAs(ADMIN.userName, "sai-mat-khau");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      WRONG_CREDENTIALS,
    );

    userEvent.clear(screen.getByPlaceholderText("Mật khẩu"));
    userEvent.type(screen.getByPlaceholderText("Mật khẩu"), ADMIN.password!);
    submit();

    expect(await screen.findByText("Trang chủ")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("Đăng nhập: thành công", () => {
  test("đăng nhập đúng đưa về trang chủ và thay thế mục /login trong lịch sử", async () => {
    const { router } = await setupLoginForm();

    loginAs(ADMIN.userName, ADMIN.password!);

    expect(await screen.findByText("Trang chủ")).toBeVisible();
    expect(router.state.location.pathname).toBe("/");
    expect(router.state.historyAction).toBe("REPLACE");
  });

  test("phiên được lưu trong localStorage chứ không phải sessionStorage", async () => {
    await setupLoginForm();

    loginAs(ADMIN.userName, ADMIN.password!);
    await screen.findByText("Trang chủ");

    expect(readStoredUser(localStorage)).toMatchObject({
      fullName: ADMIN.fullName,
      username: ADMIN.userName,
    });
    expect(sessionStorage.getItem("currentUser")).toBeNull();
  });

  test("storage không chứa mật khẩu hay access token", async () => {
    await setupLoginForm();

    loginAs(ADMIN.userName, ADMIN.password!);
    await screen.findByText("Trang chủ");

    const dump = JSON.stringify({ ...localStorage, ...sessionStorage });
    expect(dump).not.toContain(ADMIN.password!);
    expect(dump).not.toContain("mock-jwt-token");
    expect(localStorage.getItem("accessToken")).toBeNull();
    expect(sessionStorage.getItem("accessToken")).toBeNull();
  });

  test("email được cắt khoảng trắng còn mật khẩu giữ nguyên khi gửi lên", async () => {
    const requests = trackAuthRequests();
    server.use(
      http.post("/api/Authenticate", () =>
        HttpResponse.json({
          fullName: "Người Dùng",
          permisions: ["1.1"],
        }),
      ),
    );
    await setupLoginForm();

    loginAs(`  ${ADMIN.userName}  `, " mat khau co khoang ");
    await screen.findByText("Trang chủ");

    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0]).toEqual({
      userEmail: ADMIN.userName,
      password: " mat khau co khoang ",
    });
  });

  test("quyền lưu vào phiên đúng bằng quyền của vai trò tài khoản", async () => {
    await setupLoginForm();

    loginAs(ACCOUNTING.userName, ACCOUNTING.password!);
    await screen.findByText("Trang chủ");

    const accountingRole = initialRoles.find((r) => r.id === ACCOUNTING.roleId);
    expect(readStoredUser(localStorage)).toMatchObject({
      fullName: ACCOUNTING.fullName,
      roleName: accountingRole?.name,
      permisions: accountingRole?.permisions,
    });
  });
});

describe("Đăng nhập: bị từ chối", () => {
  test("sai mật khẩu hiện lỗi, giữ nguyên trang và không tạo phiên", async () => {
    const { router } = await setupLoginForm();

    loginAs(ADMIN.userName, "sai-mat-khau");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      WRONG_CREDENTIALS,
    );
    expect(router.state.location.pathname).toBe("/login");
    expect(localStorage.getItem("currentUser")).toBeNull();
    expect(screen.getByRole("button", { name: "Đăng nhập" })).toBeEnabled();
  });

  test("email không tồn tại và sai mật khẩu dùng cùng một thông báo", async () => {
    await setupLoginForm();

    loginAs("khongtontai@alta.com.vn", "abc123!");
    const unknownEmailMessage = (await screen.findByRole("alert")).textContent;

    userEvent.clear(screen.getByPlaceholderText("Tên đăng nhập"));
    userEvent.clear(screen.getByPlaceholderText("Mật khẩu"));
    loginAs(ADMIN.userName, "sai-mat-khau");
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(WRONG_CREDENTIALS),
    );

    expect(unknownEmailMessage).toBe(screen.getByRole("alert").textContent);
  });

  test("tài khoản đã bị vô hiệu hóa không đăng nhập được", async () => {
    const { router } = await setupLoginForm();

    loginAs(INACTIVE.userName, INACTIVE.password!);

    expect(await screen.findByRole("alert")).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("mã 400 từ máy chủ được hiểu là sai thông tin đăng nhập", async () => {
    server.use(
      http.post("/api/Authenticate", () =>
        HttpResponse.json({ message: "Bad request" }, { status: 400 }),
      ),
    );
    await setupLoginForm();

    loginAs(ADMIN.userName, ADMIN.password!);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      WRONG_CREDENTIALS,
    );
  });

  test.each([403, 404, 422])(
    "mã %i từ máy chủ được hiểu là sai thông tin đăng nhập thay vì lỗi kết nối",
    async (status) => {
      server.use(
        http.post("/api/Authenticate", () =>
          HttpResponse.json({ message: "Invalid credentials" }, { status }),
        ),
      );
      await setupLoginForm();

      loginAs(ADMIN.userName, "sai-mat-khau");

      expect(await screen.findByRole("alert")).toHaveTextContent(
        WRONG_CREDENTIALS,
      );
    },
  );

  test("mã 500 kèm thông báo sai mật khẩu hiện lỗi thông tin đăng nhập", async () => {
    server.use(
      http.post("/api/Authenticate", () =>
        HttpResponse.json(
          { message: "Sai tên đăng nhập hoặc mật khẩu" },
          { status: 500 },
        ),
      ),
    );
    await setupLoginForm();

    loginAs(ADMIN.userName, "sai-mat-khau");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      WRONG_CREDENTIALS,
    );
  });

  test("mã 500 hiện thông báo lỗi kết nối chứ không báo sai mật khẩu", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    server.use(
      http.post("/api/Authenticate", () =>
        HttpResponse.json({ message: "Internal error" }, { status: 500 }),
      ),
    );
    await setupLoginForm();

    loginAs(ADMIN.userName, ADMIN.password!);

    expect(await screen.findByRole("alert")).toHaveTextContent(SERVER_DOWN);
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("mất kết nối mạng hiện thông báo lỗi kết nối", async () => {
    jest.spyOn(console, "error").mockImplementation(() => undefined);
    server.use(http.post("/api/Authenticate", () => HttpResponse.error()));
    await setupLoginForm();

    loginAs(ADMIN.userName, ADMIN.password!);

    expect(await screen.findByRole("alert")).toHaveTextContent(SERVER_DOWN);
  });

  test("phản hồi 200 thiếu fullName không tạo phiên đăng nhập", async () => {
    server.use(
      http.post("/api/Authenticate", () =>
        HttpResponse.json({ permisions: ["1.1"] }),
      ),
    );
    const { router } = await setupLoginForm();

    loginAs(ADMIN.userName, ADMIN.password!);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      WRONG_CREDENTIALS,
    );
    expect(router.state.location.pathname).toBe("/login");
    expect(localStorage.getItem("currentUser")).toBeNull();
  });

  test("phản hồi có permisions sai kiểu không tạo phiên đăng nhập", async () => {
    server.use(
      http.post("/api/Authenticate", () =>
        HttpResponse.json({ fullName: "Người Dùng", permisions: [1, 2] }),
      ),
    );
    const { router } = await setupLoginForm();

    loginAs(ADMIN.userName, ADMIN.password!);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      WRONG_CREDENTIALS,
    );
    expect(router.state.location.pathname).toBe("/login");
  });
});

describe("Đăng nhập: trạng thái gửi và bàn phím", () => {
  test("khi đang gửi nút bị khóa và bấm lặp chỉ tạo một request", async () => {
    const requests = trackAuthRequests();
    server.use(
      http.post("/api/Authenticate", async () => {
        await delay(300);
        return HttpResponse.json({
          fullName: "Người Dùng",
          permisions: ["1.1"],
        });
      }),
    );
    await setupLoginForm();

    typeCredentials(ADMIN.userName, ADMIN.password!);
    submit();
    const busyButton = screen.getByRole("button", { name: "Đăng nhập" });
    await waitFor(() => expect(busyButton).toBeDisabled());
    userEvent.click(busyButton);
    userEvent.click(busyButton);

    expect(await screen.findByText("Trang chủ")).toBeVisible();
    expect(requests).toHaveLength(1);
  });

  test("Enter ở ô email chuyển focus sang mật khẩu và chưa gửi form", async () => {
    const requests = trackAuthRequests();
    // jsdom không có layout nên getClientRects luôn rỗng, handleFormEnter sẽ coi mọi ô là ẩn.
    jest
      .spyOn(HTMLElement.prototype, "getClientRects")
      .mockReturnValue([{}] as unknown as DOMRectList);
    await setupLoginForm();

    userEvent.type(
      screen.getByPlaceholderText("Tên đăng nhập"),
      `${ADMIN.userName}{enter}`,
    );

    expect(screen.getByPlaceholderText("Mật khẩu")).toHaveFocus();
    expect(requests).toHaveLength(0);
  });

  test("Enter ở ô mật khẩu gửi form đăng nhập", async () => {
    await setupLoginForm();

    userEvent.type(
      screen.getByPlaceholderText("Tên đăng nhập"),
      ADMIN.userName,
    );
    userEvent.type(
      screen.getByPlaceholderText("Mật khẩu"),
      `${ADMIN.password}{enter}`,
    );

    expect(await screen.findByText("Trang chủ")).toBeVisible();
  });
});

describe("Đăng nhập: ẩn hiện mật khẩu", () => {
  test("mật khẩu mặc định bị che và chưa có nút con mắt khi chưa gõ", async () => {
    await setupLoginForm();

    expect(screen.getByPlaceholderText("Mật khẩu")).toHaveAttribute(
      "type",
      "password",
    );
    expect(
      screen.queryByRole("button", { name: "Hiện mật khẩu" }),
    ).not.toBeInTheDocument();
  });

  test("gõ mật khẩu thì hiện nút con mắt và bấm để đổi qua lại", async () => {
    await setupLoginForm();
    const passwordInput = screen.getByPlaceholderText("Mật khẩu");

    userEvent.type(passwordInput, "abc123!");
    userEvent.click(screen.getByRole("button", { name: "Hiện mật khẩu" }));
    expect(passwordInput).toHaveAttribute("type", "text");

    userEvent.click(screen.getByRole("button", { name: "Ẩn mật khẩu" }));
    expect(passwordInput).toHaveAttribute("type", "password");
  });

  test("mật khẩu dán vào không cho phép bật nút hiện mật khẩu", async () => {
    await setupLoginForm();

    userEvent.click(screen.getByPlaceholderText("Mật khẩu"));
    userEvent.paste(screen.getByPlaceholderText("Mật khẩu"), "abc123!");

    expect(screen.getByPlaceholderText("Mật khẩu")).toHaveValue("abc123!");
    expect(
      screen.queryByRole("button", { name: "Hiện mật khẩu" }),
    ).not.toBeInTheDocument();
  });
});

describe("Đăng nhập: xác thực 2 bước (2FA)", () => {
  test("lưu username vào phiên sau bước 2 ngay cả khi response 2FA không trả trường username", async () => {
    server.use(
      http.post("/api/Authenticate", () =>
        HttpResponse.json({
          requiresTwoFactor: true,
          tempToken: "temp-token-2fa",
        }),
      ),
      http.post("/api/2fa/verify-login", () =>
        HttpResponse.json({
          token: "",
          fullName: ADMIN.fullName,
          roleName: "Quản trị hệ thống",
          permisions: ["14.1"],
        }),
      ),
    );
    await setupLoginForm();

    loginAs(ADMIN.userName, ADMIN.password!);

    const otpInput = await screen.findByPlaceholderText(
      "Nhập mã 6 số Authenticator",
    );
    userEvent.type(otpInput, "123456");
    userEvent.click(screen.getByRole("button", { name: "Xác nhận OTP" }));

    expect(await screen.findByText("Trang chủ")).toBeVisible();
    expect(readStoredUser(localStorage)).toMatchObject({
      fullName: ADMIN.fullName,
      username: ADMIN.userName,
      roleName: "Quản trị hệ thống",
    });
  });
});
