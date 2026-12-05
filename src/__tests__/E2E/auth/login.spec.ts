import { expect, test } from "@playwright/test";

// Các kịch bản xác thực này luôn chạy ở trạng thái chưa đăng nhập
test.use({ storageState: { cookies: [], origins: [] } });

test.describe("Staging E2E Sample - Xác thực & Kết nối Backend", () => {
  test("hiển thị đầy đủ trang đăng nhập và không tràn khung ngang", async ({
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
    await expect(
      page.getByRole("button", { name: "Đăng nhập" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Quên mật khẩu?" }),
    ).toBeVisible();

    const hasHorizontalOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test("báo lỗi validation khi bấm Đăng nhập lúc chưa nhập thông tin", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Đăng nhập" }).click();

    await expect(page.getByRole("alert")).toContainText(
      "Vui lòng nhập tên đăng nhập và mật khẩu.",
    );
  });

  test("gọi thật tới Azure Staging API và xử lý đúng khi sai tài khoản", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByPlaceholder("Tên đăng nhập").fill("e2e-invalid@example.com");
    await page.getByPlaceholder("Mật khẩu").fill("WrongPassword123!");

    const [authResponse] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Authenticate") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Đăng nhập" }).click(),
    ]);

    expect(authResponse.url()).toContain("azurewebsites.net");
    expect([400, 401, 403, 404]).toContain(authResponse.status());

    await expect(page.getByRole("alert")).toContainText(
      "Tên đăng nhập hoặc mật khẩu không chính xác.",
    );
  });

  test("tự động chuyển về /login khi chưa đăng nhập mà mở /clubs", async ({
    page,
  }) => {
    await page.goto("/clubs");
    await expect(page).toHaveURL(/\/login$/);
  });

  test("điều hướng được sang trang Quên mật khẩu", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Quên mật khẩu?" }).click();

    await expect(page).toHaveURL(/\/forgot-password$/);
  });
});

