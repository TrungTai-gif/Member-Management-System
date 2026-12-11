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
const VALID_TOTP = "654321";
const VALID_PASSWORD = "matkhau-moi-1";
const FORGOT_PATH = "/api/Authenticate/admin/forgot-password";
const VERIFY_OTP_PATH = "/api/Authenticate/admin/verify-otp";
const VERIFY_2FA_PATH = "/api/Authenticate/admin/verify-2fa";
const RESET_PATH = "/api/Authenticate/admin/reset-password";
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
  typeInto("Email hoặc tên đăng nhập", email);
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

describe("Quên mật khẩu: bước 1 nhập email / tên đăng nhập", () => {
  test("mở trang hiện tiêu đề và đặt focus vào ô nhập", () => {
    setupForgotPassword();

    expect(
      screen.getByRole("heading", { name: "Quên mật khẩu" }),
    ).toBeVisible();
    expect(screen.getByPlaceholderText("Email hoặc tên đăng nhập")).toHaveFocus();
  });

  test("gửi form trống hiện lỗi và không gọi API", async () => {
    const requests = trackRequests(FORGOT_PATH);
    setupForgotPassword();

    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Vui lòng nhập email hoặc tên đăng nhập",
    );
    expect(requests).toHaveLength(0);
  });

  test("tài khoản không tồn tại hiện lỗi từ máy chủ và ở lại bước 1", async () => {
    setupForgotPassword();

    typeInto("Email hoặc tên đăng nhập", "khongtontai@alta.com.vn");
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Email hoặc tài khoản không tồn tại trong hệ thống.",
    );
    expect(screen.getByPlaceholderText("Email hoặc tên đăng nhập")).toBeVisible();
    expect(screen.queryByPlaceholderText("Mã xác nhận")).not.toBeInTheDocument();
  });

  test("tài khoản hợp lệ gửi userNameOrEmail đã trim và chuyển sang bước OTP kèm đếm ngược gửi lại", async () => {
    const requests = trackRequests(FORGOT_PATH);
    setupForgotPassword();

    typeInto("Email hoặc tên đăng nhập", `  ${ADMIN.userName}  `);
    clickButton("Tiếp theo");

    expect(await screen.findByPlaceholderText("Mã xác nhận")).toBeVisible();
    expect(screen.getByText(/Gửi lại OTP \(\d+s\)/)).toBeVisible();
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0]).toEqual({ userNameOrEmail: ADMIN.userName });
  });

  test("máy chủ trả 500 hiện lỗi và ở lại bước 1", async () => {
    server.use(
      http.post(FORGOT_PATH, () =>
        HttpResponse.json({ message: "Internal error" }, { status: 500 }),
      ),
    );
    setupForgotPassword();

    typeInto("Email hoặc tên đăng nhập", ADMIN.userName);
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Không thể gửi yêu cầu đặt lại mật khẩu Admin.",
    );
    expect(screen.queryByPlaceholderText("Mã xác nhận")).not.toBeInTheDocument();
  });

  test("mất kết nối mạng hiện thông báo lỗi kết nối bằng tiếng Việt", async () => {
    server.use(http.post(FORGOT_PATH, () => HttpResponse.error()));
    setupForgotPassword();

    typeInto("Email hoặc tên đăng nhập", ADMIN.userName);
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(SERVER_DOWN);
  });

  test("khi đang gửi nút bị khóa và bấm lặp chỉ tạo một request", async () => {
    const requests = trackRequests(FORGOT_PATH);
    server.use(
      http.post(FORGOT_PATH, async () => {
        await delay(250);
        return HttpResponse.json({
          message: "OK",
          requiresTwoFactor: false,
          maskedEmail: ADMIN.userName,
          expiresInMinutes: 10,
        });
      }),
    );
    setupForgotPassword();

    typeInto("Email hoặc tên đăng nhập", ADMIN.userName);
    const nextButton = screen.getByRole("button", { name: "Tiếp theo" });
    userEvent.click(nextButton);
    await waitFor(() => expect(nextButton).toBeDisabled());
    userEvent.click(nextButton);
    userEvent.click(nextButton);

    expect(await screen.findByPlaceholderText("Mã xác nhận")).toBeVisible();
    expect(requests).toHaveLength(1);
  });
});

describe("Quên mật khẩu: bước 2 mã OTP email", () => {
  test("sang bước mã thì ô mã được đặt focus và chỉ nhận 6 chữ số", async () => {
    setupForgotPassword();
    await goToCodeStep();

    expect(screen.getByPlaceholderText("Mã xác nhận")).toHaveFocus();
    typeInto("Mã xác nhận", "12ab34567");
    expect(screen.getByPlaceholderText("Mã xác nhận")).toHaveValue("123456");
  });

  test("gửi mã trống hoặc ngắn hơn 6 số hiện lỗi và không gọi API", async () => {
    const requests = trackRequests(VERIFY_OTP_PATH);
    setupForgotPassword();
    await goToCodeStep();

    clickButton("Tiếp theo");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Vui lòng nhập mã xác nhận",
    );

    typeInto("Mã xác nhận", "123");
    clickButton("Tiếp theo");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mã xác nhận gồm 6 chữ số",
    );
    expect(requests).toHaveLength(0);
  });

  test("OTP sai báo lỗi ngay tại bước 2 và không cho sang bước sau", async () => {
    setupForgotPassword();
    await goToCodeStep();

    typeInto("Mã xác nhận", "000000");
    clickButton("Tiếp theo");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mã OTP không đúng hoặc đã hết hạn.",
    );
    expect(screen.queryByPlaceholderText("Mật khẩu mới")).not.toBeInTheDocument();
  });

  test("tài khoản không bật 2FA đi thẳng từ bước OTP sang đặt mật khẩu mới", async () => {
    const requests = trackRequests(VERIFY_OTP_PATH);
    setupForgotPassword();
    await goToCodeStep();

    typeInto("Mã xác nhận", VALID_CODE);
    clickButton("Tiếp theo");

    expect(await screen.findByPlaceholderText("Mật khẩu mới")).toBeVisible();
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0]).toEqual({
      userNameOrEmail: ADMIN.userName,
      otp: VALID_CODE,
    });
  });

  test("tài khoản có bật 2FA chuyển từ bước OTP sang trang nhập mã Authenticator rồi mới đặt mật khẩu", async () => {
    server.use(
      http.post(FORGOT_PATH, () =>
        HttpResponse.json({
          message: "OK",
          requiresTwoFactor: true,
          maskedEmail: "a***@ut.edu.vn",
          expiresInMinutes: 10,
        }),
      ),
      http.post(VERIFY_OTP_PATH, () =>
        HttpResponse.json({
          valid: true,
          requiresTwoFactor: true,
          resetToken: "token-2fa-step",
          message: "OK",
        }),
      ),
      http.post(VERIFY_2FA_PATH, async ({ request }) => {
        const body = (await request.json()) as { totpCode?: string };
        if (body.totpCode !== VALID_TOTP) {
          return HttpResponse.json(
            { valid: false, message: "Mã Authenticator không đúng." },
            { status: 401 },
          );
        }
        return HttpResponse.json({
          valid: true,
          resetToken: "token-2fa-verified",
          message: "OK",
        });
      }),
    );

    const resetRequests = trackRequests(RESET_PATH);
    setupForgotPassword();

    await goToCodeStep();
    typeInto("Mã xác nhận", VALID_CODE);
    clickButton("Tiếp theo");

    const totpInput = await screen.findByPlaceholderText("Nhập mã 6 số Authenticator");
    expect(totpInput).toBeVisible();
    expect(screen.queryByPlaceholderText("Mật khẩu mới")).not.toBeInTheDocument();

    // Nhập sai 2FA -> báo lỗi ngay tại trang 2FA
    userEvent.type(totpInput, "111111");
    clickButton("Tiếp theo");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mã Authenticator không đúng.",
    );

    // Nhập đúng 2FA -> qua trang Đặt mật khẩu mới
    userEvent.clear(totpInput);
    userEvent.type(totpInput, VALID_TOTP);
    clickButton("Tiếp theo");

    expect(await screen.findByPlaceholderText("Mật khẩu mới")).toBeVisible();
    submitNewPassword(VALID_PASSWORD);

    expect(
      await screen.findByText(/Mật khẩu của bạn đã được đặt lại/),
    ).toBeVisible();
    await waitFor(() => expect(resetRequests).toHaveLength(1));
    expect(resetRequests[0]).toEqual({
      userNameOrEmail: ADMIN.userName,
      otp: VALID_CODE,
      resetToken: "token-2fa-verified",
      newPassword: VALID_PASSWORD,
    });
  });
});

describe("Quên mật khẩu: bước đặt mật khẩu mới và điều hướng", () => {
  test("mật khẩu ngắn hơn 8 ký tự hoặc không khớp bị chặn và không gọi API", async () => {
    const requests = trackRequests(RESET_PATH);
    setupForgotPassword();
    await goToResetStep();

    submitNewPassword("abc12");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mật khẩu phải có ít nhất 8 ký tự",
    );

    userEvent.clear(screen.getByPlaceholderText("Mật khẩu mới"));
    userEvent.clear(screen.getByPlaceholderText("Nhập lại mật khẩu mới"));
    submitNewPassword(VALID_PASSWORD, "khac-mat-khau-1");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Mật khẩu nhập lại không khớp",
    );
    expect(requests).toHaveLength(0);
  });

  test("đặt lại mật khẩu thành công gửi đúng resetToken & newPassword và quay về /login", async () => {
    const requests = trackRequests(RESET_PATH);
    const { router } = setupForgotPassword();
    await goToResetStep();

    submitNewPassword(VALID_PASSWORD);

    expect(
      await screen.findByText(/Mật khẩu của bạn đã được đặt lại/),
    ).toBeVisible();
    await waitFor(() => expect(requests).toHaveLength(1));
    expect(requests[0]).toEqual({
      userNameOrEmail: ADMIN.userName,
      otp: VALID_CODE,
      resetToken: "mock-reset-token",
      newPassword: VALID_PASSWORD,
    });

    userEvent.click(screen.getByRole("button", { name: "Quay lại đăng nhập" }));
    expect(await screen.findByText("Trang đăng nhập")).toBeVisible();
    expect(router.state.location.pathname).toBe("/login");
  });

  test("bấm nút Back quay lại đúng từng bước trước", async () => {
    setupForgotPassword();
    await goToResetStep();

    clickButton("Back");
    expect(await screen.findByPlaceholderText("Mã xác nhận")).toBeVisible();

    clickButton("Back");
    expect(
      await screen.findByPlaceholderText("Email hoặc tên đăng nhập"),
    ).toBeVisible();
  });
});
