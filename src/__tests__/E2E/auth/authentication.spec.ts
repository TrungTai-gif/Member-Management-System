import { expect, test, type Page, type Response } from "@playwright/test";
import { e2eEmail, hasAdminCredentials } from "../fixtures/testData";

// Các case E2E-TRUC-01 đến 05 và 07 chạy ở trạng thái chưa đăng nhập
test.use({ storageState: { cookies: [], origins: [] } });

// Chỉ khớp đúng POST /api/Authenticate, không khớp /verify hay /logout
const isLoginUrl = (url: string) =>
  new URL(url).pathname.toLowerCase() === "/api/authenticate";

const isAuthRequest = (res: Response) =>
  isLoginUrl(res.url()) && res.request().method() === "POST";

const loginButton = (page: Page) =>
  page.getByRole("button", { name: "Đăng nhập" });

const loginAsAdmin = async (page: Page) => {
  await page.goto("/login");
  await page
    .getByPlaceholder("Tên đăng nhập")
    .fill(process.env.E2E_ADMIN_EMAIL!.trim());
  await page.getByPlaceholder("Mật khẩu").fill(process.env.E2E_ADMIN_PASSWORD!);
  const [res] = await Promise.all([
    page.waitForResponse(isAuthRequest),
    loginButton(page).click(),
  ]);
  return res;
};

test.describe("E2E-TRUC-01 đến 03: Trang đăng nhập", () => {
  test("E2E-TRUC-01 hiển thị trang đăng nhập và không tràn khung ngang", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.goto("/login");

    await expect(
      page.getByRole("heading", { name: "Đăng nhập" }),
    ).toBeVisible();
    await expect(page.getByPlaceholder("Tên đăng nhập")).toBeVisible();
    await expect(page.getByPlaceholder("Mật khẩu")).toBeVisible();
    await expect(loginButton(page)).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Quên mật khẩu?" }),
    ).toBeVisible();

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test("E2E-TRUC-02 báo lỗi khi bỏ trống cả hai ô và không gọi API", async ({
    page,
  }) => {
    let authCalled = false;
    page.on("request", (req) => {
      if (isLoginUrl(req.url()) && req.method() === "POST") authCalled = true;
    });

    await page.goto("/login");
    await loginButton(page).click();

    await expect(page.getByRole("alert")).toContainText(
      "Vui lòng nhập tên đăng nhập và mật khẩu.",
    );
    expect(authCalled).toBe(false);
  });

  test("E2E-TRUC-02 báo lỗi khi chỉ nhập tên đăng nhập, bỏ trống mật khẩu", async ({
    page,
  }) => {
    let authCalled = false;
    page.on("request", (req) => {
      if (isLoginUrl(req.url()) && req.method() === "POST") authCalled = true;
    });

    await page.goto("/login");
    await page.getByPlaceholder("Tên đăng nhập").fill(e2eEmail("blank"));
    await loginButton(page).click();

    await expect(page.getByRole("alert")).toContainText(
      "Vui lòng nhập tên đăng nhập và mật khẩu.",
    );
    expect(authCalled).toBe(false);
  });

  test("E2E-TRUC-03 báo lỗi khi tài khoản không tồn tại hoặc sai mật khẩu", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByPlaceholder("Tên đăng nhập").fill(e2eEmail("invalid"));
    await page.getByPlaceholder("Mật khẩu").fill("WrongPassword123!");

    const [res] = await Promise.all([
      page.waitForResponse(isAuthRequest),
      loginButton(page).click(),
    ]);

    expect(res.url()).toContain("azurewebsites.net");
    expect([400, 401, 403, 404]).toContain(res.status());
    await expect(page.getByRole("alert")).toContainText(
      "Tên đăng nhập hoặc mật khẩu không chính xác.",
    );
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe("E2E-TRUC-04 và 05: Đăng nhập, đăng xuất bằng tài khoản Admin", () => {
  test.skip(
    !hasAdminCredentials(),
    "Chưa cấu hình E2E_ADMIN_EMAIL và E2E_ADMIN_PASSWORD trong .env.e2e",
  );

  test("E2E-TRUC-04 đăng nhập Admin thành công và giữ phiên sau khi tải lại", async ({
    page,
  }) => {
    const res = await loginAsAdmin(page);
    expect(res.status()).toBe(200);

    await expect(page).toHaveURL(/\/$/);
    await expect(page).not.toHaveURL(/\/login/);

    await page.reload();
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page).toHaveURL(/\/$/);
  });

  test("E2E-TRUC-05 đăng xuất và bị chặn khi mở route bảo vệ", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Case này chỉ chạy trên Desktop");

    const res = await loginAsAdmin(page);
    expect(res.status()).toBe(200);
    await expect(page).not.toHaveURL(/\/login/);

    await page.goto("/profile");
    await page.getByRole("button", { name: "Đăng xuất" }).click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Đồng ý" })
      .click();
    await expect(page).toHaveURL(/\/login$/);

    for (const path of ["/clubs", "/settings/users"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
    }
  });
});

test.describe("E2E-TRUC-07: Quên mật khẩu", () => {
  test("E2E-TRUC-07 điều hướng từ trang đăng nhập sang /forgot-password", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Quên mật khẩu?" }).click();

    await expect(page).toHaveURL(/\/forgot-password$/);
    await expect(
      page.getByRole("heading", { name: "Quên mật khẩu" }),
    ).toBeVisible();
  });

  test("E2E-TRUC-07 báo lỗi khi để trống email", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByRole("button", { name: "Tiếp theo" }).click();

    await expect(page.getByRole("alert")).toContainText("Vui lòng nhập email");
  });

  test("E2E-TRUC-07 báo lỗi khi email sai định dạng", async ({ page }) => {
    await page.goto("/forgot-password");
    await page.getByPlaceholder("Email").fill("email-sai-dinh-dang");
    await page.getByRole("button", { name: "Tiếp theo" }).click();

    await expect(page.getByRole("alert")).toContainText("Email không hợp lệ");
    await expect(page).toHaveURL(/\/forgot-password$/);
  });
});
