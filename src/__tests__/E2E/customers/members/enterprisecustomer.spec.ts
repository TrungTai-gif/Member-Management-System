import { expect, Page, test } from "@playwright/test";
import {
  e2eCode,
  e2eEmail,
  e2eName,
  e2ePhone,
} from "../../fixtures/testData";

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

interface CreatedRecord {
  id?: string | number;
  apiOrigin?: string;
  name: string;
}

async function fillEnterpriseCreateForm(page: Page) {
  const code = e2eCode("ENT");
  const name = e2eName("DN");
  const companyEmail = e2eEmail("company");
  const ceoEmail = e2eEmail("ceo");
  const contactEmail = e2eEmail("contact");
  const companyPhone = e2ePhone();
  const contactPhone = e2ePhone();

  await page.getByLabel(/Mã đăng nhập/i).fill(code);
  await page.getByLabel(/Tên doanh nghiệp \(Tiếng Việt\)/i).fill(name);
  await page
    .getByLabel(/Địa chỉ trụ sở chính/i)
    .fill("123 Nguyễn Văn Cừ, Quận 5, TP.HCM");

  const phoneInputs = page.getByLabel(/Số điện thoại/i);
  const emailInputs = page.getByLabel(/Email/i);
  const fullNameInputs = page.getByLabel(/Họ và tên/i);
  const positionInputs = page.getByLabel(/Chức vụ/i);

  await phoneInputs.first().fill(companyPhone);
  await emailInputs.nth(0).fill(companyEmail);
  await emailInputs.nth(1).fill(ceoEmail);

  await fullNameInputs.last().fill("Nguyễn Văn Kiểm Thử");
  await positionInputs.last().fill("Trưởng phòng Kinh doanh");
  await phoneInputs.last().fill(contactPhone);
  await emailInputs.last().fill(contactEmail);

  await page
    .getByRole("radiogroup", { name: /Giới tính \*/i })
    .getByText("Nữ")
    .click();

  return {
    code,
    name,
    companyEmail,
    companyPhone,
  };
}

test.describe("Hội viên Doanh nghiệp (E2E-HUONG-01 -> E2E-HUONG-03)", () => {
  let createdRecord: CreatedRecord | null = null;

  test.afterEach(async ({ page }) => {
    if (!createdRecord) return;

    const target = createdRecord;
    createdRecord = null;

    // 1. Ưu tiên gọi thẳng API DELETE theo ID
    if (target.id && target.apiOrigin) {
      const delRes = await page.request
        .delete(`${target.apiOrigin}/api/EnterpriseCustomer/${target.id}`)
        .catch(() => null);
      if (delRes && delRes.ok()) return;
    }

    // 2. Fallback xóa qua UI giống hệt thao tác tay
    await page.goto("/customers/enterprise");

    const searchInput = page.getByPlaceholder("Từ khóa");
    await expect(searchInput).toBeVisible();
    await searchInput.fill(target.name);

    await Promise.all([
      page
        .waitForResponse(
          (res) =>
            res.url().includes("/api/EnterpriseCustomer") &&
            res.request().method() === "GET",
          { timeout: 5000 },
        )
        .catch(() => null),
      searchInput.press("Enter"),
    ]);

    const targetRow = page.getByRole("row", {
      name: new RegExp(escapeRegExp(target.name)),
    });

    if (await targetRow.isVisible({ timeout: 5000 }).catch(() => false)) {
      const actionButton = targetRow.getByRole("button", {
        name: "Mở menu hành động",
      });
      await actionButton.dispatchEvent("click");
      await expect(actionButton).toHaveAttribute("aria-expanded", "true");

      const deleteMenuBtn = page.getByRole("button", {
        name: "Xóa",
        exact: true,
      });
      await expect(deleteMenuBtn).toBeVisible();
      await deleteMenuBtn.click();

      const confirmBtn = page
        .getByRole("dialog")
        .getByRole("button", { name: /^(Đồng ý|Xác nhận|Xóa)$/i });
      await expect(confirmBtn).toBeVisible();

      await Promise.all([
        page
          .waitForResponse(
            (res) =>
              res.url().includes("/api/EnterpriseCustomer") &&
              res.request().method() === "DELETE",
            { timeout: 5000 },
          )
          .catch(() => null),
        confirmBtn.click(),
      ]);

      await expect(targetRow).toHaveCount(0);
    }
  });

  test("E2E-HUONG-01: Danh sách Hội viên Doanh nghiệp, tìm kiếm, lọc & phân trang", async ({
    page,
  }) => {
    const [listResponse] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/EnterpriseCustomer") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      page.goto("/customers/enterprise"),
    ]);

    expect(listResponse.ok()).toBeTruthy();

    const pageHeading = page.getByRole("heading", {
      name: "Danh sách khách hàng",
    });
    await expect(pageHeading).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Mở menu hành động" }).first(),
    ).toBeVisible();

    const page2Btn = page.getByRole("button", { name: "2", exact: true });
    if (await page2Btn.isVisible().catch(() => false)) {
      await page2Btn.click();
      await expect(pageHeading).toBeVisible();
      await page.getByRole("button", { name: "1", exact: true }).click();
    }

    const fieldFilter = page.getByLabel("Lĩnh vực");
    if (await fieldFilter.isVisible().catch(() => false)) {
      await fieldFilter.click();
      const options = page.getByRole("option");
      if ((await options.count()) > 1) {
        await options.nth(1).click();
        await expect(pageHeading).toBeVisible();
        await fieldFilter.click();
        await options.first().click();
      }
    }

    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill("DN001");
    await searchInput.press("Enter");
    await expect(pageHeading).toBeVisible();
  });

  test("E2E-HUONG-02: Validate & Tạo mới Hội viên Doanh nghiệp, F5 kiểm tra", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "E2E-HUONG-02 chỉ kiểm thử trên Desktop");

    await page.goto("/customers/enterprise/new");

    await expect(
      page.getByRole("heading", { name: "Thêm Khách hàng" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Thêm", exact: true }).click();

    const alerts = page.getByRole("alert");
    await expect(alerts.first()).toBeVisible();
    expect(await alerts.count()).toBeGreaterThanOrEqual(5);

    const { code, name } = await fillEnterpriseCreateForm(page);
    createdRecord = { name };

    const [createRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/EnterpriseCustomer") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);

    expect(createRes.ok()).toBeTruthy();
    createdRecord.apiOrigin = new URL(createRes.url()).origin;
    const createBody = (await createRes.json().catch(() => null)) as {
      id?: string | number;
      data?: { id?: string | number };
    } | null;
    createdRecord.id = createBody?.id ?? createBody?.data?.id;

    await expect(page).toHaveURL(/\/customers\/enterprise$/);

    await page.reload();

    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill(name);
    await searchInput.press("Enter");

    await expect(page.getByRole("cell", { name: code })).toBeVisible();
    await expect(page.getByRole("cell", { name })).toBeVisible();
  });

  test("E2E-HUONG-03: Chi tiết, Chỉnh sửa & tab fee-history / sponsor-history", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "E2E-HUONG-03 chỉ kiểm thử trên Desktop");

    await page.goto("/customers/enterprise/new");

    const { name } = await fillEnterpriseCreateForm(page);
    createdRecord = { name };

    const [createRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/EnterpriseCustomer") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);

    expect(createRes.ok()).toBeTruthy();
    createdRecord.apiOrigin = new URL(createRes.url()).origin;
    const createBody = (await createRes.json().catch(() => null)) as {
      id?: string | number;
      data?: { id?: string | number };
    } | null;
    createdRecord.id = createBody?.id ?? createBody?.data?.id;

    await expect(page).toHaveURL(/\/customers\/enterprise$/);

    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill(name);
    await searchInput.press("Enter");

    const createdRow = page.getByRole("row", {
      name: new RegExp(escapeRegExp(name)),
    });
    await expect(createdRow).toBeVisible();

    const actionButton = createdRow.getByRole("button", {
      name: "Mở menu hành động",
    });
    await expect(actionButton).toBeVisible();
    await actionButton.dispatchEvent("click");

    await expect(actionButton).toHaveAttribute("aria-expanded", "true");

    const detailAction = page.getByRole("button", {
      name: "Chi tiết",
      exact: true,
    });
    await expect(detailAction).toBeVisible();
    await detailAction.click();

    await expect(
      page.getByRole("heading", { name: "Chi tiết Khách hàng" }),
    ).toBeVisible();
    await expect(
      page.getByLabel(/Tên doanh nghiệp \(Tiếng Việt\)/i),
    ).toHaveText(name);

    const detailUrl = page.url();
    if (!createdRecord.id) {
      createdRecord.id = detailUrl.split("/").filter(Boolean).pop();
    }

    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await expect(
      page.getByRole("heading", { name: "Chỉnh sửa Khách hàng" }),
    ).toBeVisible();

    const updatedName = `${name} Updated`;
    const nameViInput = page.getByLabel(/Tên doanh nghiệp \(Tiếng Việt\)/i);
    await nameViInput.clear();
    await nameViInput.fill(updatedName);

    await page.getByRole("button", { name: "Lưu", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Chi tiết Khách hàng" }),
    ).toBeVisible();
    await expect(
      page.getByLabel(/Tên doanh nghiệp \(Tiếng Việt\)/i),
    ).toHaveText(updatedName);

    createdRecord.name = updatedName;

    const serverErrors: string[] = [];
    page.on("response", (res) => {
      if (res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    await page.goto(`${detailUrl}/fee-history`);
    await expect(
      page.getByRole("heading", { name: "Lịch sử đóng hội phí" }),
    ).toBeVisible();
    await expect(page.getByLabel("Thông tin hội viên")).toBeVisible();

    await page.goto(`${detailUrl}/sponsor-history`);
    await expect(
      page.getByRole("heading", { name: "Lịch sử tài trợ" }),
    ).toBeVisible();
    await expect(page.getByLabel("Tổng đóng góp")).toBeVisible();

    expect(serverErrors).toEqual([]);
  });
});