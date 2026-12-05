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

const expectFilled = async (field: Locator) => {
  await expect.poll(() => fieldValue(field)).not.toMatch(/^-?$/);
};

// E2E-TRUC-11 chỉ đọc và kiểm tra validation, không bấm Lưu nên không ghi đè dữ liệu gốc.
test.describe("E2E-TRUC-11: Cấp bậc hội viên", () => {
  test.skip(
    !hasAdminCredentials(),
    "Chưa cấu hình E2E_ADMIN_EMAIL và E2E_ADMIN_PASSWORD trong .env.e2e",
  );
  test.skip(({ isMobile }) => isMobile, "Case này chỉ chạy Desktop");
  test.skip(
    true,
    "Trang Cấp bậc hội viên đang được ẩn theo yêu cầu mentor, bỏ skip khi trang được mở lại",
  );

  test("E2E-TRUC-11 danh sách cấp bậc tải thành công từ API", async ({
    page,
  }) => {
    const [res] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url().includes("/api/MembershipLevel") &&
          r.request().method() === "GET",
      ),
      page.goto("/settings/membership-levels"),
    ]);

    expect(res.status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: "Danh sách hạng thành viên" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: /^Chi tiết hạng/ }).first(),
    ).toBeVisible();
  });

  test("E2E-TRUC-11 xem chi tiết, báo lỗi khi bỏ trống rồi Hủy giữ nguyên dữ liệu", async ({
    page,
  }) => {
    await page.goto("/settings/membership-levels");
    await page
      .getByRole("link", { name: /^Chi tiết hạng/ })
      .first()
      .click();

    await expect(page).toHaveURL(/\/settings\/membership-levels\/[^/]+$/);
    await expect(
      page.getByRole("heading", { name: "Thông tin chi tiết" }),
    ).toBeVisible();
    const originalName = await fieldValue(page.getByLabel("Tên hạng"));
    expect(originalName).not.toBe("");

    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await expect(page).toHaveURL(/\/edit$/);
    await expect(
      page.getByRole("heading", { name: "Chỉnh sửa thông tin chi tiết" }),
    ).toBeVisible();

    await page.getByLabel("Tên hạng").fill("");
    await page.getByLabel("Mức phí phải nộp").fill("");
    await page.getByLabel("Đóng góp tối thiểu").fill("");
    await page.getByRole("button", { name: "Lưu" }).click();

    for (const message of [
      "Vui lòng nhập tên hạng thành viên.",
      "Vui lòng nhập mức phí phải nộp.",
      "Vui lòng nhập đóng góp tối thiểu.",
    ]) {
      await expect(
        page.getByRole("alert").filter({ hasText: message }),
      ).toBeVisible();
    }
    await expect(page).toHaveURL(/\/edit$/);

    await page.getByRole("button", { name: "Hủy" }).click();
    await expect(page).not.toHaveURL(/\/edit$/);
    await expectValue(page.getByLabel("Tên hạng"), originalName);
  });

  test("E2E-TRUC-11 ô tiền không nhận số âm", async ({ page }) => {
    await page.goto("/settings/membership-levels");
    await page
      .getByRole("link", { name: /^Chi tiết hạng/ })
      .first()
      .click();
    await page.getByRole("button", { name: "Chỉnh sửa" }).click();

    const fee = page.getByLabel("Mức phí phải nộp");
    await fee.fill("-5000");
    await expect(fee).not.toHaveValue(/-/);

    await page.getByRole("button", { name: "Hủy" }).click();
  });
});
