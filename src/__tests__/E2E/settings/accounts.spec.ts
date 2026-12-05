import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  e2eCode,
  e2eEmail,
  e2eName,
  e2ePhone,
  hasAdminCredentials,
} from "../fixtures/testData";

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

test.skip(
  !hasAdminCredentials(),
  "Chưa cấu hình E2E_ADMIN_EMAIL và E2E_ADMIN_PASSWORD trong .env.e2e",
);

const LIST_PATH = "/settings/users/accounts";
const EMPTY_TEXT = "Không có dữ liệu phù hợp";

const rowOf = (page: Page, keyword: string) =>
  page.getByRole("row").filter({ hasText: keyword });

const openFiltered = async (page: Page, keyword: string) => {
  await page.goto(`${LIST_PATH}?search=${encodeURIComponent(keyword)}`);
  await expect(
    rowOf(page, keyword).or(page.getByText(EMPTY_TEXT)),
  ).toBeVisible();
};

const confirmDialog = async (page: Page) => {
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Đồng ý" })
    .click();
};

// Nút xóa chỉ hiện với tài khoản đang ngưng hoạt động
const deleteIfExists = async (page: Page, username: string) => {
  await openFiltered(page, username);
  const row = rowOf(page, username);
  if ((await row.count()) === 0) return;
  await row.getByRole("button", { name: /^Xóa tài khoản/ }).click();
  await confirmDialog(page);
  await expect(row).toHaveCount(0);
};

test.describe("E2E-TRUC-10: Tài khoản quản trị", () => {
  test("E2E-TRUC-10 danh sách tài khoản không tràn khung ngang", async ({
    page,
  }) => {
    await page.goto(LIST_PATH);
    await expect(page.getByPlaceholder("Từ khóa")).toBeVisible();

    const hasOverflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(hasOverflow).toBe(false);
  });

  test("E2E-TRUC-10 báo lỗi khi bỏ trống form thêm tài khoản", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Case này chỉ chạy Desktop");

    await page.goto(`${LIST_PATH}/create`);
    await page.getByRole("button", { name: "Thêm", exact: true }).click();

    for (const message of [
      "Vui lòng nhập tên đăng nhập.",
      "Vui lòng nhập tên người dùng.",
      "Vui lòng nhập email người dùng.",
      "Vui lòng nhập số điện thoại.",
      "Vui lòng nhập mật khẩu.",
    ]) {
      await expect(
        page.getByRole("alert").filter({ hasText: message }),
      ).toBeVisible();
    }
    await expect(page).toHaveURL(/\/settings\/users\/accounts\/create$/);
  });

  test.describe("CRUD", () => {
    let createdUsername = "";

    test.afterEach(async ({ page }) => {
      if (!createdUsername) return;
      await deleteIfExists(page, createdUsername);
      createdUsername = "";
    });

    test("E2E-TRUC-10 tạo, tìm, xem, sửa và xóa tài khoản", async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "Case này chỉ chạy Desktop");

      const username = e2eCode("ACC");
      const fullName = e2eName("Acc");
      const renamed = e2eName("AccEdit");
      const password = `E2e@${Date.now()}`;
      createdUsername = username;

      await test.step("Mở form Thêm tài khoản", async () => {
        await page.goto(LIST_PATH);
        await page.getByRole("button", { name: "Thêm tài khoản" }).click();
        await expect(page).toHaveURL(/\/accounts\/create$/);
      });

      await test.step("Điền thông tin và lưu với trạng thái Ngưng hoạt động", async () => {
        await page.getByLabel("Tên đăng nhập").fill(username);
        await page.getByLabel("Tên người dùng").fill(fullName);
        await page.getByLabel("Email người dùng").fill(e2eEmail("acc"));
        await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
        await page.getByLabel("Xác nhận mật khẩu").fill(password);
        await page.getByLabel("Số điện thoại").fill(e2ePhone());

        await page.getByRole("button", { name: "Vai trò" }).click();
        await page.getByRole("option").first().click();

        await page
          .getByRole("radio", { name: "Ngưng hoạt động" })
          .check({ force: true });

        await page.getByRole("button", { name: "Thêm", exact: true }).click();
        await expect(page).toHaveURL(/\/settings\/users\/accounts(\?.*)?$/);
      });

      await test.step("Tìm đúng tài khoản vừa tạo", async () => {
        await openFiltered(page, username);
        await expect(rowOf(page, username)).toContainText(fullName);
        await expect(rowOf(page, username)).toContainText("Ngưng hoạt động");
      });

      await test.step("Xem chi tiết tài khoản", async () => {
        await rowOf(page, username)
          .getByRole("button", { name: `Xem tài khoản ${username}` })
          .click();
        await expect(page).toHaveURL(
          new RegExp(`/accounts/${encodeURIComponent(username)}$`),
        );
        await expectValue(page.getByLabel("Tên đăng nhập"), username);
        await expectValue(page.getByLabel("Tên người dùng"), fullName);
      });

      await test.step("Sửa tên người dùng", async () => {
        await page.getByRole("button", { name: "Chỉnh sửa" }).click();
        await expect(page).toHaveURL(/\/edit$/);
        await page.getByLabel("Tên người dùng").fill(renamed);
        await page.getByRole("button", { name: "Lưu" }).click();
        await expect(page).not.toHaveURL(/\/edit$/);
        await expectValue(page.getByLabel("Tên người dùng"), renamed);
      });

      await test.step("Xóa tài khoản test", async () => {
        await openFiltered(page, username);
        await rowOf(page, username)
          .getByRole("button", { name: `Xóa tài khoản ${username}` })
          .click();
        await confirmDialog(page);
        await expect(rowOf(page, username)).toHaveCount(0);
        createdUsername = "";
      });
    });
  });
});
