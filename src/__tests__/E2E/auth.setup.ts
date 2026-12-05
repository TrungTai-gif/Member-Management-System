import fs from "fs";
import path from "path";
import { expect, test as setup } from "@playwright/test";

const AUTH_FILE = path.resolve(process.cwd(), "playwright/.auth/admin.json");

setup("đăng nhập Staging và lưu phiên dùng chung", async ({ page }) => {
  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });

  const email = process.env.E2E_ADMIN_EMAIL?.trim();
  const password = process.env.E2E_ADMIN_PASSWORD;

  if (!email || !password) {
    // Khi chưa cấu hình .env.e2e, tạo storageState rỗng để các bài test không cần đăng nhập vẫn chạy bình thường.
    fs.writeFileSync(
      AUTH_FILE,
      JSON.stringify({ cookies: [], origins: [] }, null, 2),
      "utf-8",
    );
    console.warn(
      "[E2E Setup] Chưa có E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD trong .env.e2e — bỏ qua bước đăng nhập dùng chung.",
    );
    return;
  }

  await page.goto("/login");
  await page.getByPlaceholder("Tên đăng nhập").fill(email);
  await page.getByPlaceholder("Mật khẩu").fill(password);

  const [authResponse] = await Promise.all([
    page.waitForResponse(
      (res) =>
        res.url().includes("/api/Authenticate") &&
        res.request().method() === "POST",
    ),
    page.getByRole("button", { name: "Đăng nhập" }).click(),
  ]);

  expect(authResponse.status()).toBe(200);
  await expect(page).not.toHaveURL(/\/login$/);

  await page.context().storageState({ path: AUTH_FILE });
});

