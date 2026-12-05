import { expect, test, type Locator, type Page } from "@playwright/test";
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

test.skip(
  !hasAdminCredentials(),
  "Chưa cấu hình E2E_ADMIN_EMAIL và E2E_ADMIN_PASSWORD trong .env.e2e",
);
test.skip(({ isMobile }) => isMobile, "Case này chỉ chạy Desktop");

const LIST_PATH = "/settings/users";

// API giới hạn mã vai trò tối đa 6 ký tự nên không dùng e2eCode (quá dài)
const roleCode = () =>
  `E${Math.random().toString(36).slice(2, 7)}`.toUpperCase();
const EMPTY_TEXT = "Không có dữ liệu phù hợp";

const rowOf = (page: Page, keyword: string) =>
  page.getByRole("row").filter({ hasText: keyword });

// Mở danh sách đã lọc theo từ khóa và chờ bảng tải xong
const openFiltered = async (page: Page, keyword: string) => {
  await page.goto(`${LIST_PATH}?search=${encodeURIComponent(keyword)}`);
  await expect(
    rowOf(page, keyword).or(page.getByText(EMPTY_TEXT)).first(),
  ).toBeVisible();
};

const confirmDialog = async (page: Page) => {
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Đồng ý" })
    .click();
};

const deleteIfExists = async (page: Page, code: string) => {
  await openFiltered(page, code);
  const row = rowOf(page, code);
  if ((await row.count()) === 0) return;
  await row.getByRole("button", { name: /^Xóa vai trò/ }).click();
  await confirmDialog(page);
  await expect(row).toHaveCount(0);
};

test.describe("E2E-TRUC-09: CRUD Vai trò và phân quyền", () => {
  let createdCode = "";

  test.afterEach(async ({ page }) => {
    if (!createdCode) return;
    await deleteIfExists(page, createdCode);
    createdCode = "";
  });

  test("E2E-TRUC-09 tạo, xem, sửa và xóa vai trò", async ({ page }) => {
    const code = roleCode();
    const name = e2eName("Role");
    const renamed = e2eName("RoleEdit");
    createdCode = code;

    await test.step("Mở form Thêm vai trò", async () => {
      await page.goto(LIST_PATH);
      await page.getByRole("button", { name: "Thêm vai trò" }).click();
      await expect(page).toHaveURL(/\/settings\/users\/create$/);
    });

    await test.step("Điền thông tin, tích nhóm quyền và lưu", async () => {
      await page.getByLabel("Tên vai trò").fill(name);
      await page.getByLabel("Mã vai trò").fill(code);

      const firstGroup = page.locator("[data-checkbox-group]").first();
      await firstGroup.getByText("Xem danh sách").first().click();
      await expect(
        firstGroup.locator("input[type='checkbox']:checked").first(),
      ).toBeChecked();

      const [createRes] = await Promise.all([
        page.waitForResponse(
          (r) =>
            new URL(r.url()).pathname.toLowerCase() === "/api/role" &&
            r.request().method() === "POST",
        ),
        page.getByRole("button", { name: "Thêm", exact: true }).click(),
      ]);
      const createInfo = `POST /api/Role gửi ${createRes.request().postData()} | trả ${createRes.status()}: ${await createRes.text()}`;
      expect(createRes.ok(), createInfo).toBe(true);
      await expect(page, createInfo).toHaveURL(/\/settings\/users(\?.*)?$/);
    });

    await test.step("Vai trò mới xuất hiện trong bảng", async () => {
      await openFiltered(page, code);
      await expect(rowOf(page, code)).toContainText(name);
    });

    await test.step("Xem chi tiết vai trò", async () => {
      await rowOf(page, code)
        .getByRole("button", { name: `Xem vai trò ${name}` })
        .click();
      await expect(page).toHaveURL(/\/settings\/users\/roles\/[^/]+$/);
      await expectValue(page.getByLabel("Tên vai trò"), name);
      await expectValue(page.getByLabel("Mã vai trò"), code);
    });

    await test.step("Sửa tên vai trò", async () => {
      await page.getByRole("button", { name: "Chỉnh sửa" }).click();
      await expect(page).toHaveURL(/\/roles\/[^/]+\/edit$/);
      await page.getByLabel("Tên vai trò").fill(renamed);
      await page.getByRole("button", { name: "Lưu" }).click();
      await expect(page).toHaveURL(/\/settings\/users\/roles\/[^/]+$/);
      await expectValue(page.getByLabel("Tên vai trò"), renamed);
    });

    await test.step("Xóa vai trò và kiểm tra biến mất khỏi bảng", async () => {
      await openFiltered(page, code);
      await rowOf(page, code)
        .getByRole("button", { name: `Xóa vai trò ${renamed}` })
        .click();
      await confirmDialog(page);
      await expect(rowOf(page, code)).toHaveCount(0);
      createdCode = "";
    });
  });

  test("E2E-TRUC-09 báo lỗi khi bỏ trống tên và mã vai trò", async ({
    page,
  }) => {
    await page.goto(`${LIST_PATH}/create`);
    await page.getByRole("button", { name: "Thêm", exact: true }).click();

    await expect(
      page.getByRole("alert").filter({ hasText: "Vui lòng nhập mã vai trò" }),
    ).toBeVisible();
    await expect(
      page.getByRole("alert").filter({ hasText: "Vui lòng nhập tên vai trò" }),
    ).toBeVisible();
    await expect(page).toHaveURL(/\/settings\/users\/create$/);
  });
});
