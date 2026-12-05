import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { initialAdminAccounts } from "../../../mocks/data/adminAccount.mock";
import { server } from "../../../mocks/server";
import {
  mountIntegrationRoutes,
  setupMswServer,
} from "../../../utils/testIntegration";
import ForgotPassword from "../../../pages/ForgotPassword/ForgotPassword";

jest.mock("react-router-dom", () => jest.requireActual("react-router"));

setupMswServer();

const ADMIN = initialAdminAccounts[0];
const VALID_CODE = "123456";
const VALID_PASSWORD = "matkhau-moi-1";
const FORGOT_PATH = "/api/Authenticate/forgot-password";
const VERIFY_PATH = "/api/Authenticate/verify-reset-code";
const RESET_PATH = "/api/Authenticate/reset-password";
const SERVER_DOWN = "Không thể kết nối máy chủ. Vui lòng thử lại sau.";

const setupForgotPassword = () =>
  mountIntegrationRoutes(
    [
      { path: "/forgot-password", element: <ForgotPassword /> },
      { path: "/login", element: <p>Trang đăng nhập</p> },
    ],
    ["/forgot-password"],
  );

const trackRequests = (pathname: string) => {
  const bodies: Array<Record<string, unknown>> = [];
  server.events.on("request:start", async ({ request }) => {
    if (
      request.method === "POST" &&
      new URL(request.url).pathname === pathname
    ) {
      bodies.push(await request.clone().json());
    }
  });
  return bodies;
};

const typeInto = (placeholder: string, value: string) =>
  userEvent.type(screen.getByPlaceholderText(placeholder), value);

const clickButton = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));

const goToCodeStep = async (email: string = ADMIN.userName) => {
  typeInto("Email", email);
  clickButton("Tiếp theo");
  await screen.findByPlaceholderText("Mã xác nhận");
};

const goToResetStep = async (code: string = VALID_CODE) => {
  await goToCodeStep();
  typeInto("Mã xác nhận", code);
  clickButton("Tiếp theo");
  await screen.findByPlaceholderText("Mật khẩu mới");
};

const submitNewPassword = (password: string, confirm: string = password) => {
  typeInto("Mật khẩu mới", password);
  typeInto("Nhập lại mật khẩu mới", confirm);
  clickButton("Lưu");
};

afterEach(() => {
  server.events.removeAllListeners();
});

describe("Quên mật khẩu: bước nhập email", () => {
  test("mở trang hiện tiêu đề và đặt focus vào ô email", () => {
    setupForgotPassword();

    expect(
      screen.getByRole("heading", { name: "Quên mật khẩu" }),
    ).toBeVisible();
    expect(screen.getByPlaceholderText("Email")).toHaveFocus();
  });

  test("gửi form trống hiện lỗi và không gọi API", async () => {
    const requests = trackRequests(FORGOT_PATH);
    setupForgotPassword();

    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Vui lòng nhập email",
    );
    expect(requests).toHaveLength(0);
  });

  test("email chỉ có khoảng trắng bị coi là chưa nhập", async () => {
    const requests = trackRequests(FORGOT_PATH);
    setupForgotPassword();

    typeInto("Email", "   ");
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Vui lòng nhập email",
    );
    expect(requests).toHaveLength(0);
  });

  test("email sai định dạng bị chặn và không gọi API", async () => {
    const requests = trackRequests(FORGOT_PATH);
    setupForgotPassword();

    typeInto("Email", "nguoidung@congty");
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email không hợp lệ",
    );
    expect(requests).toHaveLength(0);
  });

  test("email không tồn tại hiện lỗi từ máy chủ và ở lại bước email", async () => {
    setupForgotPassword();

    typeInto("Email", "khongtontai@alta.com.vn");
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email không tồn tại trong hệ thống.",
    );
    expect(screen.getByPlaceholderText("Email")).toBeVisible();
    expect(
      screen.queryByPlaceholderText("Mã xác nhận"),
    ).not.toBeInTheDocument();
  });

  test("email hợp lệ được cắt khoảng trắng rồi gửi lên và chuyển sang bước mã", async () => {
    const requests = trackRequests(FORGOT_PATH);
    setupForgotPassword();

    typeInto("Email", `  ${ADMIN.userName}  `);
    clickButton("Tiếp theo");

    expect(await screen.findByText("Nhập mã xác nhận")).toBeVisible();
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0]).toEqual({ email: ADMIN.userName });
  });

  test("máy chủ trả 500 hiện lỗi và ở lại bước email", async () => {
    server.use(
      http.post(FORGOT_PATH, () =>
        HttpResponse.json({ message: "Internal error" }, { status: 500 }),
      ),
    );
    setupForgotPassword();

    typeInto("Email", ADMIN.userName);
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Không thể gửi mã xác nhận.",
    );
    expect(
      screen.queryByPlaceholderText("Mã xác nhận"),
    ).not.toBeInTheDocument();
  });

  test("mất kết nối mạng hiện thông báo lỗi kết nối bằng tiếng Việt", async () => {
    server.use(http.post(FORGOT_PATH, () => HttpResponse.error()));
    setupForgotPassword();

    typeInto("Email", ADMIN.userName);
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(SERVER_DOWN);
  });

  test("khi đang gửi nút bị khóa và bấm lặp chỉ tạo một request", async () => {
    const requests = trackRequests(FORGOT_PATH);
    server.use(
      http.post(FORGOT_PATH, async () => {
        await delay(300);
        return HttpResponse.json({ success: true });
      }),
    );
    setupForgotPassword();

    typeInto("Email", ADMIN.userName);
    const nextButton = screen.getByRole("button", { name: "Tiếp theo" });
    userEvent.click(nextButton);
    await waitFor(() => expect(nextButton).toBeDisabled());
    userEvent.click(nextButton);
    userEvent.click(nextButton);

    expect(await screen.findByText("Nhập mã xác nhận")).toBeVisible();
    expect(requests).toHaveLength(1);
  });
});

describe("Quên mật khẩu: bước mã xác nhận", () => {
  test("sang bước mã thì ô mã được đặt focus", async () => {
    setupForgotPassword();

    await goToCodeStep();

    expect(screen.getByPlaceholderText("Mã xác nhận")).toHaveFocus();
  });

  test("ô mã chỉ nhận chữ số và tối đa 6 ký tự", async () => {
    setupForgotPassword();
    await goToCodeStep();

    typeInto("Mã xác nhận", "12ab34567");

    expect(screen.getByPlaceholderText("Mã xác nhận")).toHaveValue("123456");
  });

  test("gửi mã trống hiện lỗi và không gọi API", async () => {
    const requests = trackRequests(VERIFY_PATH);
    setupForgotPassword();
    await goToCodeStep();

    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Vui lòng nhập mã xác nhận",
    );
    expect(requests).toHaveLength(0);
  });

  test("mã ngắn hơn 6 chữ số hiện lỗi và không được gửi lên máy chủ", async () => {
    const requests = trackRequests(VERIFY_PATH);
    setupForgotPassword();
    await goToCodeStep();

    typeInto("Mã xác nhận", "123");
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mã xác nhận gồm 6 chữ số",
    );
    expect(requests).toHaveLength(0);
  });

  test("mã sai hiện lỗi và ở lại bước mã", async () => {
    setupForgotPassword();
    await goToCodeStep();

    typeInto("Mã xác nhận", "000000");
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mã xác nhận không đúng.",
    );
    expect(
      screen.queryByPlaceholderText("Mật khẩu mới"),
    ).not.toBeInTheDocument();
  });

  test("mã đúng gửi kèm email và chuyển sang bước đặt mật khẩu", async () => {
    const requests = trackRequests(VERIFY_PATH);
    setupForgotPassword();
    await goToCodeStep();

    typeInto("Mã xác nhận", VALID_CODE);
    clickButton("Tiếp theo");

    expect(await screen.findByText("Mật khẩu mới")).toBeVisible();
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0]).toEqual({ email: ADMIN.userName, code: VALID_CODE });
  });

  test("máy chủ trả 500 khi xác thực mã hiện lỗi và ở lại bước mã", async () => {
    server.use(
      http.post(VERIFY_PATH, () =>
        HttpResponse.json({ message: "Internal error" }, { status: 500 }),
      ),
    );
    setupForgotPassword();
    await goToCodeStep();

    typeInto("Mã xác nhận", VALID_CODE);
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Không thể xác thực mã xác nhận.",
    );
    expect(screen.getByPlaceholderText("Mã xác nhận")).toBeVisible();
  });
});

describe("Quên mật khẩu: bước đặt mật khẩu mới", () => {
  test("mật khẩu ngắn hơn 8 ký tự bị chặn và không gọi API", async () => {
    const requests = trackRequests(RESET_PATH);
    setupForgotPassword();
    await goToResetStep();

    submitNewPassword("abc12");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mật khẩu phải có ít nhất 8 ký tự",
    );
    expect(requests).toHaveLength(0);
  });

  test("mật khẩu nhập lại không khớp bị chặn và không gọi API", async () => {
    const requests = trackRequests(RESET_PATH);
    setupForgotPassword();
    await goToResetStep();

    submitNewPassword(VALID_PASSWORD, "khac-mat-khau-1");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mật khẩu nhập lại không khớp",
    );
    expect(requests).toHaveLength(0);
  });

  test("mật khẩu 7 ký tự bị chặn theo cùng chính sách tối thiểu 8 ký tự của form tài khoản admin", async () => {
    const requests = trackRequests(RESET_PATH);
    setupForgotPassword();
    await goToResetStep();

    submitNewPassword("abcd123");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mật khẩu phải có ít nhất 8 ký tự",
    );
    expect(requests).toHaveLength(0);
  });

  test("ô mật khẩu mặc định có type password và nút con mắt chỉ đổi đúng ô của nó", async () => {
    setupForgotPassword();
    await goToResetStep();
    const newPasswordInput = screen.getByPlaceholderText("Mật khẩu mới");
    const confirmInput = screen.getByPlaceholderText("Nhập lại mật khẩu mới");

    expect(newPasswordInput).toHaveAttribute("type", "password");
    expect(confirmInput).toHaveAttribute("type", "password");

    userEvent.click(
      screen.getAllByRole("button", { name: "Hiện mật khẩu" })[0],
    );

    expect(newPasswordInput).toHaveAttribute("type", "text");
    expect(confirmInput).toHaveAttribute("type", "password");
  });

  test("đặt lại thành công gửi đúng email, mã, mật khẩu và hiện màn hoàn tất", async () => {
    const requests = trackRequests(RESET_PATH);
    setupForgotPassword();
    await goToResetStep();

    submitNewPassword(VALID_PASSWORD);

    expect(
      await screen.findByText(/Mật khẩu của bạn đã được đặt lại/),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Quay lại đăng nhập" }),
    ).toBeVisible();
    expect(
      screen.queryByPlaceholderText("Mật khẩu mới"),
    ).not.toBeInTheDocument();
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0]).toEqual({
      email: ADMIN.userName,
      code: VALID_CODE,
      newPassword: VALID_PASSWORD,
    });
  });

  test("mật khẩu mới giữ nguyên khoảng trắng khi gửi lên", async () => {
    const requests = trackRequests(RESET_PATH);
    setupForgotPassword();
    await goToResetStep();

    submitNewPassword("  matkhau-moi-1  ");

    await screen.findByText(/Mật khẩu của bạn đã được đặt lại/);
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0].newPassword).toBe("  matkhau-moi-1  ");
  });

  test("mã bị từ chối ở bước cuối hiện lỗi và không sang màn hoàn tất", async () => {
    server.use(
      http.post(RESET_PATH, () =>
        HttpResponse.json({ message: "Mã hết hạn" }, { status: 400 }),
      ),
    );
    setupForgotPassword();
    await goToResetStep();

    submitNewPassword(VALID_PASSWORD);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mã xác nhận không đúng.",
    );
    expect(
      screen.queryByText(/Mật khẩu của bạn đã được đặt lại/),
    ).not.toBeInTheDocument();
  });

  test("máy chủ trả 500 hiện lỗi và ở lại bước đặt mật khẩu", async () => {
    server.use(
      http.post(RESET_PATH, () =>
        HttpResponse.json({ message: "Internal error" }, { status: 500 }),
      ),
    );
    setupForgotPassword();
    await goToResetStep();

    submitNewPassword(VALID_PASSWORD);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Đặt lại mật khẩu thất bại.",
    );
    expect(screen.getByPlaceholderText("Mật khẩu mới")).toBeVisible();
  });
});

describe("Quên mật khẩu: hoàn tất", () => {
  test("Quay lại đăng nhập chuyển sang /login", async () => {
    const { router } = setupForgotPassword();
    await goToResetStep();
    submitNewPassword(VALID_PASSWORD);

    userEvent.click(
      await screen.findByRole("button", { name: "Quay lại đăng nhập" }),
    );

    expect(await screen.findByText("Trang đăng nhập")).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
  });
});

describe("Quên mật khẩu: điều hướng quay lại", () => {
  test("bấm nút Back ở bước nhập email chuyển về /login", async () => {
    const { router } = setupForgotPassword();

    clickButton("Back");

    expect(await screen.findByText("Trang đăng nhập")).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
  });

  test("bấm nút Back ở bước mã xác nhận quay lại bước email và xóa lỗi cũ", async () => {
    setupForgotPassword();
    await goToCodeStep();

    clickButton("Tiếp theo");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Vui lòng nhập mã xác nhận",
    );

    clickButton("Back");

    expect(await screen.findByPlaceholderText("Email")).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("bấm nút Back ở bước đặt mật khẩu mới quay lại bước mã xác nhận", async () => {
    setupForgotPassword();
    await goToResetStep();

    clickButton("Back");

    expect(await screen.findByPlaceholderText("Mã xác nhận")).toBeVisible();
  });

  test("liên kết Quay lại đăng nhập ở bước email dẫn thẳng về /login", async () => {
    const { router } = setupForgotPassword();

    userEvent.click(screen.getByRole("link", { name: "Quay lại đăng nhập" }));

    expect(await screen.findByText("Trang đăng nhập")).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
  });
});
