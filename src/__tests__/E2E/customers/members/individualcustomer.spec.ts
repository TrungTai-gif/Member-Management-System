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

async function fillIndividualCreateForm(
  page: Page,
  overrides?: {
    code?: string;
    fullName?: string;
    email?: string;
    phone?: string;
  },
) {
  const code = overrides?.code ?? e2eCode("IND");
  const fullName = overrides?.fullName ?? e2eName("CN");
  const email = overrides?.email ?? e2eEmail("cn");
  const phone = overrides?.phone ?? e2ePhone();

  await page.getByLabel(/Mã đăng nhập/i).fill(code);
  await page.getByLabel(/Họ và tên/i).fill(fullName);
  await page.getByLabel(/Ngày sinh/i).first().fill("1996-08-15");

  await page
    .getByRole("radiogroup", { name: /Giới tính/i })
    .getByText("Nữ")
    .click();

  await page.getByLabel(/Số điện thoại/i).fill(phone);
  await page.getByLabel(/Email/i).fill(email);
  await page.getByLabel(/Đơn vị/i).fill("Công ty Alta");
  await page.getByText("Không", { exact: true }).click();

  return { code, fullName, email, phone };
}

test.describe("Hội viên Cá nhân & Negative Validation (E2E-HUONG-04 -> E2E-HUONG-05)", () => {
  let createdRecords: CreatedRecord[] = [];

  test.afterEach(async ({ page, isMobile }) => {
    if (createdRecords.length === 0) return;

    const targets = [...createdRecords];
    createdRecords = [];

    for (const target of targets) {
      // 1. Ưu tiên gọi thẳng API DELETE theo ID
      if (target.id && target.apiOrigin) {
        const delRes = await page.request
          .delete(`${target.apiOrigin}/api/Individual/${target.id}`)
          .catch(() => null);
        if (delRes && delRes.ok()) continue;
      }

      // 2. Fallback xóa qua UI giống hệt thao tác tay
      await page.goto("/customers/individual");

      const searchInput = page.getByPlaceholder("Từ khóa");
      await expect(searchInput).toBeVisible();
      await searchInput.fill(target.name);

      await Promise.all([
        page
          .waitForResponse(
            (res) =>
              res.url().includes("/api/Individual") &&
              res.request().method() === "GET",
            { timeout: 5000 },
          )
          .catch(() => null),
        searchInput.press("Enter"),
      ]);

      const targetRow = page.getByRole("row", {
        name: new RegExp(escapeRegExp(target.name)),
      });

      const actionButton = isMobile
        ? page.getByRole("button", { name: "Mở menu hành động" }).last()
        : targetRow.getByRole("button", { name: "Mở menu hành động" });

      if (await actionButton.isVisible({ timeout: 5000 }).catch(() => false)) {
        await actionButton.dispatchEvent("click");
        await expect(actionButton).toHaveAttribute("aria-expanded", "true");

        const deleteMenuBtn = page
          .getByRole("button", { name: "Xóa", exact: true })
          .last();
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
                res.url().includes("/api/Individual") &&
                res.request().method() === "DELETE",
              { timeout: 5000 },
            )
            .catch(() => null),
          confirmBtn.click(),
        ]);

        await expect(actionButton).toHaveCount(0);
      }
    }
  });

  test("E2E-HUONG-04: CRUD Hội viên Cá nhân (/customers/individual*) & xem lịch sử hội phí/tài trợ", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/customers/individual");
    await expect(
      page.getByRole("heading", { name: "Danh sách khách hàng" }),
    ).toBeVisible();

    await page.goto("/customers/individual/new");
    await expect(
      page.getByRole("heading", { name: "Thêm Khách hàng" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Thêm", exact: true }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    const { fullName } = await fillIndividualCreateForm(page);
    const record: CreatedRecord = { name: fullName };
    createdRecords.push(record);

    const [createRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Individual") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);
    expect(createRes.ok()).toBeTruthy();

    record.apiOrigin = new URL(createRes.url()).origin;
    const createBody = (await createRes.json().catch(() => null)) as {
      id?: string | number;
      data?: { id?: string | number };
    } | null;
    record.id = createBody?.id ?? createBody?.data?.id;

    await expect(page).toHaveURL(/\/customers\/individual$/);

    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill(fullName);
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Individual") &&
          res.request().method() === "GET",
      ),
      searchInput.press("Enter"),
    ]);

    await expect(
      isMobile
        ? page.getByText(fullName).last()
        : page.getByText(fullName).first(),
    ).toBeVisible();

    const actionButton = isMobile
      ? page.getByRole("button", { name: "Mở menu hành động" }).last()
      : page
          .getByRole("row", { name: new RegExp(escapeRegExp(fullName)) })
          .getByRole("button", { name: "Mở menu hành động" });

    await expect(actionButton).toBeVisible();

    const detailBtn = page
      .getByRole("button", { name: "Chi tiết", exact: true })
      .last();

    if (isMobile) {
      await expect(async () => {
        if (!(await detailBtn.isVisible())) {
          await actionButton.click();
        }
        await detailBtn.click({ timeout: 2000 });
      }).toPass({ timeout: 10000 });
    } else {
      await actionButton.dispatchEvent("click");
      await expect(detailBtn).toBeVisible();
      await detailBtn.dispatchEvent("click");
    }

    await expect(
      page.getByRole("heading", { name: "Chi tiết Khách hàng" }),
    ).toBeVisible();
    await expect(page.getByLabel(/Họ và tên/i)).toHaveText(fullName);

    const detailUrl = page.url();
    if (!record.id) {
      record.id = detailUrl.split("/").filter(Boolean).pop();
    }

    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await expect(
      page.getByRole("heading", { name: "Chỉnh sửa Khách hàng" }),
    ).toBeVisible();

    const updatedName = `${fullName} Updated`;
    const nameInput = page.getByLabel(/Họ và tên/i);
    await nameInput.clear();
    await nameInput.fill(updatedName);

    await page.getByRole("button", { name: "Lưu", exact: true }).click();
    await expect(
      page.getByRole("heading", { name: "Chi tiết Khách hàng" }),
    ).toBeVisible();
    await expect(page.getByLabel(/Họ và tên/i)).toHaveText(updatedName);

    record.name = updatedName;

    if (!isMobile) {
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

      await page.goto(`${detailUrl}/sponsor-history`);
      await expect(
        page.getByRole("heading", { name: "Lịch sử tài trợ" }),
      ).toBeVisible();

      expect(serverErrors).toEqual([]);
    }
  });

  test("E2E-HUONG-05: Negative test — nhập email/SĐT sai định dạng và trùng mã/email khi tạo Hội viên", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "E2E-HUONG-05 chỉ kiểm thử trên Desktop");
    test.fail(
      true,
      "Known BE Bug: Staging chưa chặn trùng loginCode/email khi tạo Hội viên",
    );

    await page.goto("/customers/individual/new");
    await page.getByLabel(/Email/i).fill("email-sai-dinh-dang");
    await page.getByLabel(/Số điện thoại/i).fill("090abc");

    await page.getByRole("button", { name: "Thêm", exact: true }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await expect(page).toHaveURL(/\/customers\/individual\/new$/);

    const { code, fullName, email } = await fillIndividualCreateForm(page);
    const firstRecord: CreatedRecord = { name: fullName };
    createdRecords.push(firstRecord);

    const [createRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Individual") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);
    expect(createRes.ok()).toBeTruthy();

    firstRecord.apiOrigin = new URL(createRes.url()).origin;
    const body1 = (await createRes.json().catch(() => null)) as {
      id?: string | number;
      data?: { id?: string | number };
    } | null;
    firstRecord.id = body1?.id ?? body1?.data?.id;

    await page.goto("/customers/individual/new");
    const dupName = e2eName("CN_DUP");
    await fillIndividualCreateForm(page, {
      code,
      fullName: dupName,
      email,
    });

    const [dupRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Individual") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);

    if (dupRes.ok()) {
      const body2 = (await dupRes.json().catch(() => null)) as {
        id?: string | number;
        data?: { id?: string | number };
      } | null;
      createdRecords.push({
        id: body2?.id ?? body2?.data?.id,
        apiOrigin: new URL(dupRes.url()).origin,
        name: dupName,
      });
    }

    expect(dupRes.ok()).toBeFalsy();
    await expect(page).toHaveURL(/\/customers\/individual\/new$/);
  });
});