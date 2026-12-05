import { expect, test, type Page } from "@playwright/test";
import { e2eEmail, e2eName } from "../fixtures/testData";
import {
  apiDeleteSafe,
  expectNoHorizontalOverflow,
  extractApiOrigin,
  formatLocalDate,
  STAGING_API_FALLBACK,
  trackPageErrors,
} from "./helpers";

const isDesktopViewport = (page: Page): boolean =>
  (page.viewportSize()?.width ?? 1280) >= 768;

test.describe("E2E Lịch tổng, Lịch họp & Lịch sự kiện (devHuy)", () => {
  let createdMeetingId: number | null = null;
  let apiOrigin = STAGING_API_FALLBACK;

  test.afterEach(async ({ page }) => {
    if (createdMeetingId !== null) {
      await apiDeleteSafe(page, apiOrigin, `/api/Meeting/${createdMeetingId}`);
      createdMeetingId = null;
    }
  });

  const getTargetDateInCurrentMonth = (): Date => {
    const now = new Date();
    const lastDay = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
    ).getDate();
    const day = Math.min(now.getDate() + 2, lastDay);
    return new Date(now.getFullYear(), now.getMonth(), day);
  };

  const findMeetingIdInMonth = async (
    page: Page,
    type: "meeting" | "event",
    title: string,
    date: Date,
  ): Promise<number | null> => {
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    const res = await page.request.get(
      `${apiOrigin}/api/Meeting/${month}/${year}/All/${type}`,
    );
    if (!res.ok()) return null;
    const list = (await res.json()) as Array<{
      meetingId?: number;
      meetingTitle?: string;
    }>;
    const found = list.find((m) => m.meetingTitle === title);
    return typeof found?.meetingId === "number" ? found.meetingId : null;
  };

  const fillMeetingBaseForm = async (
    page: Page,
    title: string,
    date: Date,
    startHour = "09",
    endHour = "11",
  ) => {
    const isoDate = formatLocalDate(date);
    await page.locator('input[name="host"]').fill("Ban tổ chức E2E");
    await page.locator('input[name="title"]').fill(title);
    await page.locator('textarea[name="content"]').fill("Nội dung kiểm thử E2E");
    await page.locator('input[name="location"]').fill("Phòng họp HCA E2E");

    await page.locator('input[name="startHour"]').fill(startHour);
    await page.locator('input[name="startMinute"]').fill("00");
    await page.locator('input[type="date"]').nth(0).fill(isoDate, { force: true });

    await page.locator('input[name="endHour"]').fill(endHour);
    await page.locator('input[name="endMinute"]').fill("00");
    await page.locator('input[type="date"]').nth(1).fill(isoDate, { force: true });
  };

  const createMeetingViaUi = async (
    page: Page,
    type: "meeting" | "event",
    title: string,
    date: Date,
    startHour = "09",
    endHour = "11",
  ) => {
    const base = type === "meeting" ? "/calendar/meetings" : "/calendar/events";
    await page.goto(`${base}/create`);
    await fillMeetingBaseForm(page, title, date, startHour, endHour);

    const [postRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Meeting") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);
    apiOrigin = extractApiOrigin(postRes);
    expect([200, 201]).toContain(postRes.status());
    await expect(page).toHaveURL(new RegExp(`${base}$`));

    createdMeetingId = await findMeetingIdInMonth(page, type, title, date);
    expect(createdMeetingId).not.toBeNull();
  };

  const openEditFromCalendar = async (page: Page, title: string) => {
    const main = page.locator("main");
    await main.getByText(title).first().click();
    const editBtn = page.getByRole("button", { name: "Chỉnh sửa" });
    await expect
      .poll(
        async () => {
          if (await editBtn.isVisible()) return true;
          const matches = main.getByText(title);
          if ((await matches.count()) > 1) {
            await matches.last().click();
          }
          return editBtn.isVisible();
        },
        { timeout: 10_000 },
      )
      .toBe(true);
    await editBtn.click();
  };

  test("E2E-HUY-05: Xem Lịch tổng, Lịch họp & Lịch sự kiện, đổi Tháng & kiểm tra không vỡ chữ", async ({
    page,
  }) => {
    const pageErrors = trackPageErrors(page);

    const routes = ["/calendar", "/calendar/meetings", "/calendar/events"];
    for (const route of routes) {
      const [res] = await Promise.all([
        page.waitForResponse(
          (r) =>
            r.url().includes("/api/Meeting/") && r.request().method() === "GET",
        ),
        page.goto(route),
      ]);
      apiOrigin = extractApiOrigin(res);
      expect(res.status()).toBe(200);

      await expect(page.getByText(/Đang tải/i)).toHaveCount(0);
      await expectNoHorizontalOverflow(page);

      const weekdayHeaders = page.locator("th, [role='columnheader']");
      if ((await weekdayHeaders.count()) > 0) {
        const box = await weekdayHeaders.first().boundingBox();
        if (box) {
          expect(box.height).toBeLessThan(80);
        }
      }
    }

    const monthBtn = page.getByRole("button", { name: "Tháng" });
    await expect(monthBtn).toBeVisible();
    await monthBtn.click();
    const targetMonthOption = page.getByRole("option", { name: "01" });
    if (await targetMonthOption.isVisible().catch(() => false)) {
      const [monthRes] = await Promise.all([
        page.waitForResponse(
          (r) =>
            r.url().includes("/api/Meeting/") && r.request().method() === "GET",
        ),
        targetMonthOption.click(),
      ]);
      expect(monthRes.status()).toBe(200);
      await expectNoHorizontalOverflow(page);
    }

    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-06: CRUD Lịch họp (/calendar/meetings/create, /:id/edit) kèm validate giờ & F5 kiểm tra DB", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "CRUD Lịch họp chạy trên Desktop");
    testInfo.fail(
      true,
      "BUG-HUY-03: PUT /api/Meeting/{id} trả 200 nhưng không lưu meetingTitle mới xuống PostgreSQL sau F5",
    );
    const pageErrors = trackPageErrors(page);

    await page.goto("/calendar/meetings/create");
    await expect(
      page.getByRole("button", { name: "Thêm", exact: true }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Thêm", exact: true }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    const targetDate = getTargetDateInCurrentMonth();
    const title = e2eName("LichHop");
    await fillMeetingBaseForm(page, title, targetDate, "14", "10");
    await page.getByRole("button", { name: "Thêm", exact: true }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    await page.locator('input[name="startHour"]').fill("09");
    await page.locator('input[name="endHour"]').fill("11");

    const [postRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Meeting") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);
    apiOrigin = extractApiOrigin(postRes);
    expect([200, 201]).toContain(postRes.status());

    await expect(page).toHaveURL(/\/calendar\/meetings$/);
    await expect(page.getByText(title).first()).toBeVisible();

    createdMeetingId = await findMeetingIdInMonth(
      page,
      "meeting",
      title,
      targetDate,
    );
    expect(createdMeetingId).not.toBeNull();

    const updatedTitle = `${title} Edited`;
    await openEditFromCalendar(page, title);
    await expect(page).toHaveURL(/\/calendar\/meetings\/\d+\/edit$/);
    await expect(page.locator('input[name="title"]')).toHaveValue(title);
    await page.locator('input[name="title"]').fill(updatedTitle);

    const [putRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes(`/api/Meeting/${createdMeetingId}`) &&
          res.request().method() === "PUT",
      ),
      page.getByRole("button", { name: "Cập nhật", exact: true }).click(),
    ]);
    expect([200, 204]).toContain(putRes.status());

    await expect(page).toHaveURL(/\/calendar\/meetings$/);
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Meeting/") &&
          res.request().method() === "GET",
      ),
      page.reload(),
    ]);
    await expect(page.getByText(updatedTitle).first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-06d: Xóa (Hủy lịch) Lịch họp E2E trực tiếp qua giao diện & F5 xác minh biến mất", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "Xóa Lịch họp chạy trên Desktop");
    const pageErrors = trackPageErrors(page);

    const targetDate = getTargetDateInCurrentMonth();
    const title = e2eName("DelLichHop");
    await createMeetingViaUi(page, "meeting", title, targetDate, "10", "12");

    await openEditFromCalendar(page, title);
    await expect(page).toHaveURL(/\/calendar\/meetings\/\d+\/edit$/);

    await page.getByRole("button", { name: "Hủy lịch", exact: true }).click();
    const [delRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes(`/api/Meeting/${createdMeetingId}`) &&
          res.request().method() === "DELETE",
      ),
      page.getByRole("button", { name: /Đồng ý|Xác nhận/i }).last().click(),
    ]);
    expect([200, 204]).toContain(delRes.status());
    createdMeetingId = null;

    await expect(page).toHaveURL(/\/calendar\/meetings$/);
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Meeting/") &&
          res.request().method() === "GET",
      ),
      page.reload(),
    ]);
    await expect(page.locator("main").getByText(title)).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-07: CRUD Lịch sự kiện (/calendar/events/create, /:id/edit) & kiểm tra hiển thị trên lịch tổng", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "CRUD Lịch sự kiện chạy trên Desktop");
    testInfo.fail(
      true,
      "BUG-HUY-03: PUT /api/Meeting/{id} trả 200 nhưng không lưu meetingTitle mới xuống PostgreSQL sau F5",
    );
    const pageErrors = trackPageErrors(page);

    const targetDate = getTargetDateInCurrentMonth();
    const title = e2eName("SuKien");

    await page.goto("/calendar/events/create");
    await fillMeetingBaseForm(page, title, targetDate, "13", "15");

    const [postRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Meeting") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);
    apiOrigin = extractApiOrigin(postRes);
    expect([200, 201]).toContain(postRes.status());

    await expect(page).toHaveURL(/\/calendar\/events$/);
    await expect(page.getByText(title).first()).toBeVisible();

    createdMeetingId = await findMeetingIdInMonth(
      page,
      "event",
      title,
      targetDate,
    );
    expect(createdMeetingId).not.toBeNull();

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Meeting/") &&
          res.request().method() === "GET",
      ),
      page.goto("/calendar"),
    ]);
    await expect(page.getByText(title).first()).toBeVisible();

    const updatedTitle = `${title} Edited`;
    await openEditFromCalendar(page, title);
    await expect(page).toHaveURL(/\/calendar\/events\/\d+\/edit$/);
    await expect(page.locator('input[name="title"]')).toHaveValue(title);
    await page.locator('input[name="title"]').fill(updatedTitle);

    const [putRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes(`/api/Meeting/${createdMeetingId}`) &&
          res.request().method() === "PUT",
      ),
      page.getByRole("button", { name: "Cập nhật", exact: true }).click(),
    ]);
    expect([200, 204]).toContain(putRes.status());

    await expect(page).toHaveURL(/\/calendar(\/events)?$/);
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Meeting/") &&
          res.request().method() === "GET",
      ),
      page.reload(),
    ]);
    await expect(page.getByText(updatedTitle).first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-07c: Xóa (Hủy lịch) Lịch sự kiện E2E qua giao diện & xác minh biến mất trên /calendar", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "Xóa Lịch sự kiện chạy trên Desktop");
    const pageErrors = trackPageErrors(page);

    const targetDate = getTargetDateInCurrentMonth();
    const title = e2eName("DelSuKien");
    await createMeetingViaUi(page, "event", title, targetDate, "14", "16");

    await openEditFromCalendar(page, title);
    await expect(page).toHaveURL(/\/calendar\/events\/\d+\/edit$/);

    await page.getByRole("button", { name: "Hủy lịch", exact: true }).click();
    const [delRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes(`/api/Meeting/${createdMeetingId}`) &&
          res.request().method() === "DELETE",
      ),
      page.getByRole("button", { name: /Đồng ý|Xác nhận/i }).last().click(),
    ]);
    expect([200, 204]).toContain(delRes.status());
    createdMeetingId = null;

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Meeting/") &&
          res.request().method() === "GET",
      ),
      page.goto("/calendar"),
    ]);
    await expect(page.locator("main").getByText(title)).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-06g: Tạo Lịch họp kèm Email ngoài danh sách (extraEmail0) phải lưu và giữ lại sau F5", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "Kiểm tra email ngoài Lịch chạy trên Desktop");
    testInfo.fail(
      true,
      "BUG-HUY-04: POST /api/Meeting kèm Email ngoài danh sách trong meetingOptions gây lỗi HTTP 500 trên Staging",
    );
    const pageErrors = trackPageErrors(page);

    const targetDate = getTargetDateInCurrentMonth();
    const title = e2eName("MeetExtEmail");
    const extraEmail = e2eEmail("meet");

    await page.goto("/calendar/meetings/create");
    await fillMeetingBaseForm(page, title, targetDate, "11", "12");
    await page.locator('input[name="extraEmail0"]').fill(extraEmail);

    const [postRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Meeting") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);
    apiOrigin = extractApiOrigin(postRes);
    expect([200, 201]).toContain(postRes.status());
    await expect(page).toHaveURL(/\/calendar\/meetings$/);

    createdMeetingId = await findMeetingIdInMonth(
      page,
      "meeting",
      title,
      targetDate,
    );
    expect(createdMeetingId).not.toBeNull();

    await openEditFromCalendar(page, title);
    await expect(page.locator('input[name="extraEmail0"]')).toHaveValue(
      extraEmail,
    );
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-06h: Chỉnh sửa Lịch họp (PUT) đổi giờ họp & thêm Người tham dự kiểm tra lưu bền vững sau F5", async ({
    page,
  }, testInfo) => {
    testInfo.skip(
      !isDesktopViewport(page),
      "Kiểm tra PUT giờ họp & người tham dự chạy trên Desktop",
    );
    testInfo.fail(
      true,
      "BUG-HUY-05: PUT /api/Meeting/{id} lưu được giờ bắt đầu/kết thúc nhưng KHÔNG lưu thay đổi danh sách Người tham dự (meetingOptions) sau F5",
    );
    const pageErrors = trackPageErrors(page);

    const targetDate = getTargetDateInCurrentMonth();
    const title = e2eName("MeetPutTimeAtt");
    await createMeetingViaUi(page, "meeting", title, targetDate, "09", "10");

    await openEditFromCalendar(page, title);

    // Đổi giờ họp từ 09:00-10:00 sang 14:30-16:00 và tick chọn người tham dự đầu tiên
    await page.locator('input[name="startHour"]').fill("14");
    await page.locator('input[name="startMinute"]').fill("30");
    await page.locator('input[name="endHour"]').fill("16");
    await page.locator('input[name="endMinute"]').fill("00");

    const firstCheckbox = page.locator('table input[type="checkbox"]').nth(1);
    await expect(firstCheckbox).toBeVisible();
    await firstCheckbox.check();
    await expect(firstCheckbox).toBeChecked();

    const [putRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes(`/api/Meeting/${createdMeetingId}`) &&
          res.request().method() === "PUT",
      ),
      page.getByRole("button", { name: "Cập nhật", exact: true }).click(),
    ]);
    expect([200, 204]).toContain(putRes.status());

    // F5 mở lại form sửa để xác minh giờ mới và người tham dự đã lưu xuống DB
    await openEditFromCalendar(page, title);
    await expect(page.locator('input[name="startHour"]')).toHaveValue("14");
    await expect(page.locator('input[name="startMinute"]')).toHaveValue("30");
    await expect(page.locator('input[name="endHour"]')).toHaveValue("16");
    await expect(
      page.locator('table input[type="checkbox"]').nth(1),
    ).toBeChecked();
    expect(pageErrors).toEqual([]);
  });
});
