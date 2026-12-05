import { expect, test, type Locator } from "@playwright/test";
import { hasAdminCredentials } from "../fixtures/testData";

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

// E2E-TRUC-12 không bấm Cập nhật với dữ liệu hợp lệ nên thông tin tổ chức trên Staging giữ nguyên.
test.describe("E2E-TRUC-12: Thông tin liên hệ tổ chức", () => {
  test.skip(
    !hasAdminCredentials(),
    "Chưa cấu hình E2E_ADMIN_EMAIL và E2E_ADMIN_PASSWORD trong .env.e2e",
  );
  test.skip(({ isMobile }) => isMobile, "Case này chỉ chạy Desktop");

  const fields = ["Tổng đài", "Website", "Fanpage", "Email", "Địa chỉ"];

  test("E2E-TRUC-12 hiển thị đầy đủ thông tin tổ chức", async ({ page }) => {
    const [res] = await Promise.all([
      page.waitForResponse(
        (r) =>
          new URL(r.url()).pathname.toLowerCase() === "/api/contact" &&
          r.request().method() === "GET",
      ),
      page.goto("/settings/contact"),
    ]);
    expect(res.status()).toBe(200);

    await expect(page.getByRole("heading", { name: "Liên hệ" })).toBeVisible();
    for (const label of fields) {
      await expect(page.getByLabel(label)).toBeVisible();
    }
  });

  test("E2E-TRUC-12 báo lỗi validation ở trang chỉnh sửa rồi Hủy giữ nguyên dữ liệu", async ({
    page,
  }) => {
    await page.goto("/settings/contact");
    await expect(page.getByLabel("Email")).toBeVisible();
    const originalEmail = await fieldValue(page.getByLabel("Email"));

    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await expect(page).toHaveURL(/\/settings\/contact\/edit$/);

    await page.getByLabel("Email").fill("email-sai-dinh-dang");
    await expect(
      page.getByRole("alert").filter({ hasText: "Email không đúng định dạng" }),
    ).toBeVisible();

    await page.getByLabel("Tổng đài").fill("");
    await page.getByRole("button", { name: "Cập nhật" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Vui lòng nhập Tổng đài" }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/settings\/contact\/edit$/);

    await page.getByRole("button", { name: "Hủy" }).click();
    await expect(page).toHaveURL(/\/settings\/contact$/);
    await expectValue(page.getByLabel("Email"), originalEmail);
  });
});
