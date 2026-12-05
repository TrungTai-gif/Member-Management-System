import { expect, test, type Locator } from "@playwright/test";
import { e2eName, hasAdminCredentials } from "../fixtures/testData";

// Trường chỉ đọc được render là div role="textbox", trường đang sửa là input
const fieldValue = (field: Locator) =>
  field.evaluate((el) =>
    el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement
      ? el.value
      : (el.textContent ?? "").trim(),
  );

const expectValue = async (field: Locator, expected: string) => {
  await expect.poll(() => fieldValue(field)).toBe(expected);
};

const expectFilled = async (field: Locator) => {
  await expect.poll(() => fieldValue(field)).not.toMatch(/^-?$/);
};

// E2E-TRUC-08 dùng phiên Admin từ auth.setup.ts và không lưu thay đổi nào lên Staging.
test.describe("E2E-TRUC-08: Thông tin cá nhân", () => {
  test.skip(
    !hasAdminCredentials(),
    "Chưa cấu hình E2E_ADMIN_EMAIL và E2E_ADMIN_PASSWORD trong .env.e2e",
  );
  test.skip(({ isMobile }) => isMobile, "Case này chỉ chạy Desktop");

  test.beforeEach(async ({ page }) => {
    await page.goto("/profile");
    await expectFilled(page.getByLabel("Tên đăng nhập"));
  });

  test("E2E-TRUC-08 mở /profile từ menu tài khoản và hiển thị dữ liệu thật", async ({
    page,
  }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /^Mở hồ sơ/ }).click();

    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText("Thông tin cơ bản").first()).toBeVisible();

    await expectFilled(page.getByLabel("Tên người dùng"));
    await expectFilled(page.getByLabel("Tên đăng nhập"));
    await expect(page.getByLabel("Số điện thoại")).toBeVisible();
    await expectFilled(page.getByLabel("Email"));
    await expectFilled(page.getByLabel("Vai trò"));
  });

  test("E2E-TRUC-08 sửa tên rồi bấm Hủy thì khôi phục giá trị gốc", async ({
    page,
  }) => {
    const name = page.getByLabel("Tên người dùng");
    await expectFilled(name);
    const original = await fieldValue(name);

    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await name.fill(e2eName("Profile"));
    await expect.poll(() => fieldValue(name)).not.toBe(original);

    await page.getByRole("button", { name: "Hủy" }).click();
    await expectValue(name, original);
    await expect(page.getByRole("button", { name: "Chỉnh sửa" })).toBeVisible();
  });

  test("E2E-TRUC-08 báo lỗi khi xóa trắng tên người dùng", async ({ page }) => {
    const name = page.getByLabel("Tên người dùng");
    await expectFilled(name);
    const original = await fieldValue(name);

    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await name.fill("");
    await page.getByRole("button", { name: "Lưu" }).click();

    await expect(
      page
        .getByRole("alert")
        .filter({ hasText: "Vui lòng nhập tên người dùng." }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Hủy" }).click();
    await expectValue(name, original);
  });
});
