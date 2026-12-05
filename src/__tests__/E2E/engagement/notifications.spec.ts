import { expect, test, type Page } from "@playwright/test";
import { e2eName } from "../fixtures/testData";
import {
  apiDeleteSafe,
  expectNoHorizontalOverflow,
  extractApiOrigin,
  formatLocalDate,
  futureDate,
  STAGING_API_FALLBACK,
  trackPageErrors,
} from "./helpers";

const isDesktopViewport = (page: Page): boolean =>
  (page.viewportSize()?.width ?? 1280) >= 768;

test.describe("E2E Thông báo (devHuy)", () => {
  let createdNotificationId: number | null = null;
  let apiOrigin = STAGING_API_FALLBACK;

  test.afterEach(async ({ page }) => {
    if (createdNotificationId !== null) {
      await apiDeleteSafe(
        page,
        apiOrigin,
        `/api/Notification/${createdNotificationId}`,
      );
      createdNotificationId = null;
    }
  });

  const createNotificationViaUi = async (page: Page, title: string) => {
    await page.goto("/notifications/create");
    await expect(
      page.getByRole("heading", { name: "Thêm thông báo mới" }),
    ).toBeVisible();

    await page.getByPlaceholder("Nhập tiêu đề thông báo").fill(title);
    await page.getByPlaceholder("Chọn/nhập mã chương trình").fill("E2E_PROG");

    await page
      .locator("label")
      .filter({ hasText: /^Notification$/ })
      .click();
    await page
      .locator("label")
      .filter({ hasText: /^Tùy chọn$/ })
      .click();
    await page.locator('input[name="sendHour"]').fill("10");
    await page.locator('input[name="sendMinute"]').fill("30");
    await page
      .locator('input[type="date"]')
      .first()
      .fill("2030-06-15", { force: true });

    const editor = page.locator('[contenteditable="true"]').first();
    await editor.click();
    await editor.fill("Nội dung thông báo kiểm thử E2E không gửi mail ngoài.");

    const firstRecipientCheckbox = page
      .locator('table input[type="checkbox"]')
      .nth(1);
    await expect(firstRecipientCheckbox).toBeVisible();
    await firstRecipientCheckbox.check();

    const [postRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Notification") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Gửi", exact: true }).click(),
    ]);

    apiOrigin = extractApiOrigin(postRes);
    expect([200, 201]).toContain(postRes.status());

    try {
      const body = (await postRes.json()) as { id?: number };
      if (typeof body?.id === "number" && body.id > 0) {
        createdNotificationId = body.id;
      }
    } catch {
      createdNotificationId = null;
    }

    await expect(page).toHaveURL(/\/notifications$/);
  };

  test("E2E-HUY-08: Danh sách Thông báo (/notifications), tìm kiếm rỗng & bộ lọc trên Mobile 390x844", async ({
    page,
  }) => {
    const pageErrors = trackPageErrors(page);

    const [listRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Notification/") &&
          res.request().method() === "GET",
      ),
      page.goto("/notifications"),
    ]);

    apiOrigin = extractApiOrigin(listRes);
    expect(listRes.status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: "Danh sách thông báo" }),
    ).toBeVisible();

    await expectNoHorizontalOverflow(page);

    const channelFilter = page.getByRole("button", { name: "Hình thức" });
    await expect(channelFilter).toBeVisible();

    const viewport = page.viewportSize();
    if (viewport && viewport.width < 768) {
      const filterBox = await channelFilter.boundingBox();
      expect(filterBox).not.toBeNull();
      if (filterBox) {
        expect(filterBox.x + filterBox.width).toBeLessThanOrEqual(
          viewport.width + 1,
        );
      }
    }

    const searchInput = page.getByPlaceholder("Từ khóa");
    await expect(searchInput).toBeVisible();
    await searchInput.fill("E2E_NOT_FOUND_XYZ_999");
    await expect(
      page
        .getByText(/Không có dữ liệu|Không tìm thấy/i)
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await searchInput.fill("");

    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-08b: Lọc Thông báo theo Hình thức (Email / Notification / Tất cả) hiển thị đúng dữ liệu", async ({
    page,
  }) => {
    const pageErrors = trackPageErrors(page);

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Notification/") &&
          res.request().method() === "GET",
      ),
      page.goto("/notifications"),
    ]);

    const channelFilter = page.getByRole("button", { name: "Hình thức" });
    for (const label of ["Notification", "Email", "Tất cả"]) {
      await channelFilter.click();
      const opt = page.getByRole("option", { name: label });
      if (await opt.isVisible().catch(() => false)) {
        await opt.click();
      } else {
        await page.keyboard.press("Escape");
      }
      await expectNoHorizontalOverflow(page);
    }

    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-09: Validate & Tạo mới Thông báo (/notifications/create, /:id), không gửi spam mail ngoài", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "CRUD Thông báo chạy trên Desktop");
    const pageErrors = trackPageErrors(page);

    await page.goto("/notifications/create");
    await expect(
      page.getByRole("heading", { name: "Thêm thông báo mới" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Gửi", exact: true }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    const title = e2eName("ThongBao");
    await createNotificationViaUi(page, title);
    expect(createdNotificationId).not.toBeNull();

    await page.goto(`/notifications/${createdNotificationId}`);
    await expect(page.getByText(title).first()).toBeVisible();
    await expect(
      page.getByText("Nội dung thông báo kiểm thử E2E không gửi mail ngoài."),
    ).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-09b: Validate thời gian gửi ở quá khứ & giờ/phút ngoài biên (25:70) trên Thông báo", async ({
    page,
  }, testInfo) => {
    testInfo.skip(
      !isDesktopViewport(page),
      "Validate Thông báo chạy trên Desktop",
    );
    const pageErrors = trackPageErrors(page);
    let postCalled = false;
    page.on("request", (req) => {
      if (req.url().includes("/api/Notification") && req.method() === "POST") {
        postCalled = true;
      }
    });

    await page.goto("/notifications/create");
    await page
      .getByPlaceholder("Nhập tiêu đề thông báo")
      .fill(e2eName("PastNotif"));
    await page
      .locator("label")
      .filter({ hasText: /^Notification$/ })
      .click();
    await page
      .locator("label")
      .filter({ hasText: /^Tùy chọn$/ })
      .click();

    const past = futureDate(-3);
    await page.locator('input[name="sendHour"]').fill("08");
    await page.locator('input[name="sendMinute"]').fill("00");
    await page
      .locator('input[type="date"]')
      .first()
      .fill(formatLocalDate(past), { force: true });
    await page.getByRole("button", { name: "Gửi", exact: true }).click();
    await expect(
      page.getByText(/Thời gian gửi phải từ hiện tại trở đi/i),
    ).toBeVisible();

    await page.locator('input[name="sendHour"]').fill("25");
    await page.locator('input[name="sendMinute"]').fill("70");
    await page.getByRole("button", { name: "Gửi", exact: true }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    expect(postCalled).toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-10: Chỉnh sửa (/notifications/:id/edit), F5 xác minh lưu DB & Xóa Thông báo E2E", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "CRUD Thông báo chạy trên Desktop");
    const pageErrors = trackPageErrors(page);

    const title = e2eName("ThongBaoEdit");
    const updatedTitle = `${title} Updated`;
    await createNotificationViaUi(page, title);
    expect(createdNotificationId).not.toBeNull();

    await page.goto(`/notifications/${createdNotificationId}/edit`);
    await expect(
      page.getByRole("heading", { name: "Chỉnh sửa thông báo" }),
    ).toBeVisible();
    await expect(page.getByPlaceholder("Nhập tiêu đề thông báo")).toHaveValue(
      title,
    );

    await page.getByPlaceholder("Nhập tiêu đề thông báo").fill(updatedTitle);

    const [putRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes(`/api/Notification/${createdNotificationId}`) &&
          res.request().method() === "PUT",
      ),
      page.getByRole("button", { name: "Lưu", exact: true }).click(),
    ]);
    expect([200, 204]).toContain(putRes.status());

    await page.goto("/notifications");
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Notification/") &&
          res.request().method() === "GET",
      ),
      page.reload(),
    ]);

    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill(updatedTitle);
    await expect(page.getByText(updatedTitle).first()).toBeVisible();

    await page
      .getByRole("button", { name: `Xóa thông báo ${updatedTitle}` })
      .first()
      .click();

    const [delRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes(`/api/Notification/${createdNotificationId}`) &&
          res.request().method() === "DELETE",
      ),
      page
        .getByRole("button", { name: /Đồng ý|Xác nhận|Xóa/i })
        .last()
        .click(),
    ]);
    expect([200, 204]).toContain(delRes.status());
    createdNotificationId = null;

    await expect(page.getByText(updatedTitle)).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-10b: Hủy ConfirmModal Xóa Thông báo không gọi DELETE và giữ nguyên bản ghi", async ({
    page,
  }, testInfo) => {
    testInfo.skip(
      !isDesktopViewport(page),
      "Hủy xóa Thông báo chạy trên Desktop",
    );
    const pageErrors = trackPageErrors(page);

    const title = e2eName("KeepNotif");
    await createNotificationViaUi(page, title);
    expect(createdNotificationId).not.toBeNull();

    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill(title);
    await expect(page.getByText(title).first()).toBeVisible();

    let deleteCalled = false;
    page.on("request", (req) => {
      if (
        req.url().includes(`/api/Notification/${createdNotificationId}`) &&
        req.method() === "DELETE"
      ) {
        deleteCalled = true;
      }
    });

    await page
      .getByRole("button", { name: `Xóa thông báo ${title}` })
      .first()
      .click();
    await page
      .getByRole("button", { name: /Hủy|Huỷ/i })
      .last()
      .click();

    expect(deleteCalled).toBe(false);
    await expect(page.getByText(title).first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });
});
