import { expect, test } from "@playwright/test";
import { hasAdminCredentials } from "../fixtures/testData";

test.describe("E2E-TRUC-12: Thông tin liên hệ tổ chức", () => {
  test.skip(
    !hasAdminCredentials(),
    "Chưa cấu hình E2E_ADMIN_EMAIL và E2E_ADMIN_PASSWORD trong .env.e2e",
  );
  test.skip(({ isMobile }) => isMobile, "Case này chỉ chạy Desktop");

  const fields = ["Tổng đài", "Website", "Fanpage", "Email", "Địa chỉ"];

  test("E2E-TRUC-12 hiển thị đầy đủ thông tin mặc định và báo toast khi bấm Chỉnh sửa", async ({
    page,
  }) => {
    await page.goto("/settings/contact");

    await expect(page.getByRole("heading", { name: "Liên hệ" })).toBeVisible();
    for (const label of fields) {
      await expect(page.getByLabel(label)).toBeVisible();
    }

    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await expect(page.getByText("Tính năng đang phát triển")).toBeVisible();
    await expect(page).toHaveURL(/\/settings\/contact$/);
  });
});
