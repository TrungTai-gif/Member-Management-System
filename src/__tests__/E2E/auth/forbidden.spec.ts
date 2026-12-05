import { expect, test } from "@playwright/test";

// E2E-TRUC-06 cần một tài khoản Staging không có quyền 13.1 và 14.1.
// Khai báo thêm E2E_LIMITED_EMAIL và E2E_LIMITED_PASSWORD trong .env.e2e của riêng bạn.
test.use({ storageState: { cookies: [], origins: [] } });

const limitedEmail = process.env.E2E_LIMITED_EMAIL?.trim();
const limitedPassword = process.env.E2E_LIMITED_PASSWORD;

test.describe("E2E-TRUC-06: Phân quyền RBAC chuyển hướng 403", () => {
  test.skip(
    !limitedEmail || !limitedPassword,
    "Chưa cấu hình E2E_LIMITED_EMAIL và E2E_LIMITED_PASSWORD trong .env.e2e",
  );
  test.skip(({ isMobile }) => isMobile, "Case này chỉ chạy trên Desktop");

  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByPlaceholder("Tên đăng nhập").fill(limitedEmail!);
    await page.getByPlaceholder("Mật khẩu").fill(limitedPassword!);

    const [res] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes("/api/Authenticate") &&
          r.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Đăng nhập" }).click(),
    ]);
    expect(res.status()).toBe(200);
    await expect(page).not.toHaveURL(/\/login/);
  });

  for (const path of ["/settings/users", "/settings/users/accounts"]) {
    test(`E2E-TRUC-06 bị chuyển sang /403 khi mở ${path}`, async ({ page }) => {
      await page.goto(path);

      await expect(page).toHaveURL(/\/403$/);
      await expect(
        page.getByRole("heading", { name: "Truy cập bị từ chối" }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Về trang chủ" }),
      ).toBeVisible();
    });
  }
});
