import fs from "fs";
import { expect, test, type Page } from "@playwright/test";
import { e2eEmail, e2eName } from "../fixtures/testData";
import {
  apiDeleteSafe,
  expectNoHorizontalOverflow,
  extractApiOrigin,
  formatDateTimeLocal,
  futureDate,
  STAGING_API_FALLBACK,
  trackPageErrors,
} from "./helpers";

const isDesktopViewport = (page: Page): boolean =>
  (page.viewportSize()?.width ?? 1280) >= 768;

test.describe("E2E Hoạt động & Khách tham gia (devHuy)", () => {
  let createdEventId: number | null = null;
  let apiOrigin = STAGING_API_FALLBACK;

  test.afterEach(async ({ page }) => {
    if (createdEventId !== null) {
      await apiDeleteSafe(page, apiOrigin, `/api/Event/${createdEventId}`);
      createdEventId = null;
    }
  });

  const fillActivityForm = async (
    page: Page,
    title: string,
    location = "Hội trường HCA E2E",
    content = "Nội dung kiểm thử E2E hoạt động",
  ) => {
    const start = futureDate(30);
    const end = futureDate(31);

    await page.getByPlaceholder("Nhập tên hoạt động").fill(title);
    await page
      .locator('input[name="startsAt"]')
      .fill(formatDateTimeLocal(start, 9, 0));
    await page
      .locator('input[name="endsAt"]')
      .fill(formatDateTimeLocal(end, 11, 0));
    await page.getByPlaceholder("Nhập địa điểm").fill(location);
    await page.getByPlaceholder("Nhập nội dung").fill(content);

    const audienceTrigger = page.getByRole("button", {
      name: /Chọn đối tượng|Tất cả|Ban chấp hành/i,
    });
    await audienceTrigger.click();
    await page
      .getByRole("checkbox", { name: "Ban chấp hành" })
      .check({ force: true });
    await page.keyboard.press("Escape");
  };

  const lookupEventIdByTitle = async (
    page: Page,
    title: string,
  ): Promise<number | null> => {
    const token = title.split(" ").pop() || title;
    const res = await page.request.get(
      `${apiOrigin}/api/Event/events/1900-01-01/2999-12-31/1/100?searchText=${encodeURIComponent(token)}`,
    );
    if (!res.ok()) return null;
    const items = (await res.json()) as Array<{
      eventId?: number;
      eventTitle?: string;
    }>;
    const found = items.find((it) => it.eventTitle?.includes(token));
    return typeof found?.eventId === "number" && found.eventId > 0
      ? found.eventId
      : null;
  };

  const createActivityViaUi = async (page: Page, title: string) => {
    await page.goto("/activities/new");
    await expect(
      page.getByRole("heading", { name: "Thêm hoạt động" }),
    ).toBeVisible();

    await fillActivityForm(page, title);

    const [postRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event") &&
          !res.url().includes("/events/") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);

    apiOrigin = extractApiOrigin(postRes);
    expect([200, 201]).toContain(postRes.status());

    try {
      const body = (await postRes.json()) as { eventId?: number; id?: number };
      const id = body?.eventId ?? body?.id;
      if (typeof id === "number" && id > 0) {
        createdEventId = id;
      }
    } catch {
      // Tra cứu từ danh sách nếu BE không trả JSON eventId.
    }

    await expect(page).toHaveURL(/\/activities$/);

    if (createdEventId === null) {
      createdEventId = await lookupEventIdByTitle(page, title);
    }
  };

  test("E2E-HUY-01: Danh sách Hoạt động (/activities), tìm kiếm & mở chi tiết /activities/:id", async ({
    page,
  }) => {
    const pageErrors = trackPageErrors(page);

    const [listRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event/events/") &&
          res.request().method() === "GET",
      ),
      page.goto("/activities"),
    ]);

    apiOrigin = extractApiOrigin(listRes);
    expect(listRes.status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: "Danh sách hoạt động" }),
    ).toBeVisible();
    await expectNoHorizontalOverflow(page);

    const searchInput = page.getByPlaceholder(/Từ khóa|Tìm kiếm/i);
    await expect(searchInput).toBeVisible();
    const [searchRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event/events/") &&
          res.request().method() === "GET",
      ),
      searchInput.fill("HCA"),
    ]);
    expect(searchRes.status()).toBe(200);

    const [resetRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event/events/") &&
          res.request().method() === "GET",
      ),
      searchInput.fill(""),
    ]);
    expect(resetRes.status()).toBe(200);

    const firstDetailLink = page
      .locator(
        'a[href^="/activities/"]:not([href$="/edit"]):not([href$="/new"])',
      )
      .filter({ visible: true })
      .first();
    if (await firstDetailLink.isVisible().catch(() => false)) {
      await firstDetailLink.click();
      await expect(page).toHaveURL(/\/activities\/\d+$/);
      await expect(
        page.getByRole("heading", { name: "Chi tiết hoạt động" }),
      ).toBeVisible();
    }

    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-01b: Tìm kiếm không có kết quả hiển thị trạng thái rỗng & kiểm tra DateRangePicker", async ({
    page,
  }) => {
    const pageErrors = trackPageErrors(page);

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event/events/") &&
          res.request().method() === "GET",
      ),
      page.goto("/activities"),
    ]);

    const searchInput = page.getByPlaceholder(/Từ khóa|Tìm kiếm/i);
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event/events/") &&
          res.url().includes("E2E_NO_MATCH") &&
          res.request().method() === "GET",
      ),
      searchInput.fill("E2E_NO_MATCH_99999"),
    ]);
    await expect(
      page
        .getByText(/Không có dữ liệu|Không tìm thấy/i)
        .filter({ visible: true })
        .first(),
    ).toBeVisible();

    const openFromCal = page.getByRole("button", { name: /Mở lịch từ ngày/i });
    await expect(openFromCal).toBeVisible();
    await openFromCal.click();
    await page.keyboard.press("Escape");

    await expectNoHorizontalOverflow(page);
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-02: Validate bỏ trống & Tạo mới Hoạt động (/activities/new), F5 kiểm tra tồn tại", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "CRUD Hoạt động chạy trên Desktop");
    const pageErrors = trackPageErrors(page);

    await page.goto("/activities/new");
    await expect(
      page.getByRole("heading", { name: "Thêm hoạt động" }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Thêm", exact: true }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    const title = e2eName("HoatDong");
    await createActivityViaUi(page, title);

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event/events/") &&
          res.request().method() === "GET",
      ),
      page.reload(),
    ]);

    const searchInput = page.getByPlaceholder(/Từ khóa|Tìm kiếm/i);
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event/events/") &&
          res.request().method() === "GET",
      ),
      searchInput.fill(title),
    ]);
    await expect(page.getByText(title).first()).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-02b: Validate thời gian kết thúc nhỏ hơn bắt đầu & thời gian bắt đầu ở quá khứ", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "Validate thời gian chạy trên Desktop");
    const pageErrors = trackPageErrors(page);
    let postCalled = false;
    page.on("request", (req) => {
      if (
        req.url().includes("/api/Event") &&
        !req.url().includes("/events/") &&
        req.method() === "POST"
      ) {
        postCalled = true;
      }
    });

    await page.goto("/activities/new");
    const title = e2eName("InvalidTime");
    await fillActivityForm(page, title);

    // 1. Thời gian kết thúc nhỏ hơn bắt đầu
    const future = futureDate(20);
    await page
      .locator('input[name="startsAt"]')
      .fill(formatDateTimeLocal(future, 15, 0));
    await page
      .locator('input[name="endsAt"]')
      .fill(formatDateTimeLocal(future, 10, 0));
    await page.getByRole("button", { name: "Thêm", exact: true }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    // 2. Thời gian bắt đầu trong quá khứ
    const past = futureDate(-10);
    await page
      .locator('input[name="startsAt"]')
      .fill(formatDateTimeLocal(past, 9, 0));
    await page
      .locator('input[name="endsAt"]')
      .fill(formatDateTimeLocal(future, 11, 0));
    await page.getByRole("button", { name: "Thêm", exact: true }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();

    expect(postCalled).toBe(false);
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-03: Xem chi tiết & Chỉnh sửa (/activities/:id/edit), F5 kiểm tra lưu DB", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "CRUD Hoạt động chạy trên Desktop");
    testInfo.fail(
      true,
      "BUG-HUY-01: PUT /api/Event/{id} trả 200 nhưng không lưu eventTitle mới xuống PostgreSQL sau F5",
    );
    const pageErrors = trackPageErrors(page);

    const title = e2eName("HoatDongEdit");
    const uniqueToken = title.split(" ").pop() || title;
    const updatedTitle = `${title} Updated`;
    await createActivityViaUi(page, title);
    expect(createdEventId).not.toBeNull();

    await page.goto(`/activities/${createdEventId}`);
    await expect(
      page.getByRole("heading", { name: "Chi tiết hoạt động" }),
    ).toBeVisible();
    await expect(page.getByText(title).first()).toBeVisible();

    await page.goto(`/activities/${createdEventId}/edit`);
    await expect(
      page.getByRole("heading", { name: "Cập nhật hoạt động" }),
    ).toBeVisible();
    await page.getByPlaceholder("Nhập tên hoạt động").fill(updatedTitle);
    await page.getByPlaceholder("Nhập địa điểm").fill("Phòng họp E2E Mới");

    const [putRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes(`/api/Event/${createdEventId}`) &&
          res.request().method() === "PUT",
      ),
      page.getByRole("button", { name: "Cập nhật", exact: true }).click(),
    ]);
    expect([200, 204]).toContain(putRes.status());
    await expect(page).toHaveURL(/\/activities$/);

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event/events/") &&
          res.request().method() === "GET",
      ),
      page.reload(),
    ]);
    const searchInput = page.getByPlaceholder(/Từ khóa|Tìm kiếm/i);
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event/events/") &&
          res.url().includes(encodeURIComponent(uniqueToken)) &&
          res.request().method() === "GET",
      ),
      searchInput.fill(uniqueToken),
    ]);
    const targetRow = page.locator("tbody tr", { hasText: uniqueToken }).first();
    await expect(targetRow).toBeVisible();
    await expect(targetRow).toContainText(updatedTitle);
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-03b: Hủy ConfirmModal không gọi DELETE, xác nhận Xóa hoạt động E2E & F5 biến mất", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "Xóa Hoạt động chạy trên Desktop");
    const pageErrors = trackPageErrors(page);

    const title = e2eName("HoatDongDel");
    const uniqueToken = title.split(" ").pop() || title;
    await createActivityViaUi(page, title);
    expect(createdEventId).not.toBeNull();

    const searchInput = page.getByPlaceholder(/Từ khóa|Tìm kiếm/i);
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event/events/") &&
          res.url().includes(encodeURIComponent(uniqueToken)) &&
          res.request().method() === "GET",
      ),
      searchInput.fill(uniqueToken),
    ]);
    const targetRow = page.locator("tbody tr", { hasText: uniqueToken }).first();
    await expect(targetRow).toBeVisible();

    // 1. Bấm Xóa rồi bấm Hủy -> không gọi DELETE
    let deleteCalled = false;
    page.on("request", (req) => {
      if (
        req.url().includes(`/api/Event/${createdEventId}`) &&
        req.method() === "DELETE"
      ) {
        deleteCalled = true;
      }
    });
    await targetRow.getByRole("button", { name: /^Xóa / }).click();
    await page.getByRole("button", { name: /Hủy|Huỷ/i }).last().click();
    expect(deleteCalled).toBe(false);
    await expect(targetRow).toBeVisible();

    // 2. Xác nhận Xóa -> DELETE 200 -> F5 không còn trong bảng
    await targetRow.getByRole("button", { name: /^Xóa / }).click();
    const [delRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes(`/api/Event/${createdEventId}`) &&
          res.request().method() === "DELETE",
      ),
      page.getByRole("button", { name: /Đồng ý|Xác nhận|Xóa/i }).last().click(),
    ]);
    expect([200, 204]).toContain(delRes.status());
    createdEventId = null;

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event/events/") &&
          res.request().method() === "GET",
      ),
      page.reload(),
    ]);
    await expect(page.locator("tbody tr", { hasText: uniqueToken })).toHaveCount(
      0,
    );
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-04: Quản lý Khách tham gia Hoạt động (/activities/:id/participants)", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "Quản lý Khách tham gia chạy trên Desktop");
    const pageErrors = trackPageErrors(page);

    const title = e2eName("HoatDongPart");
    await createActivityViaUi(page, title);
    expect(createdEventId).not.toBeNull();

    await page.goto(`/activities/${createdEventId}`);
    await expect(
      page.getByRole("heading", { name: "Chi tiết hoạt động" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Danh sách Khách hàng" }).click();
    await expect(page).toHaveURL(
      new RegExp(`/activities/${createdEventId}/participants$`),
    );
    await expect(
      page.getByRole("heading", { name: "Danh sách Khách hàng" }),
    ).toBeVisible();
    await expect(page.getByText("Tổng số Khách hàng")).toBeVisible();
    await expect(page.getByText("Số lượng Khách hàng tham gia")).toBeVisible();
    await expect(
      page.getByText("Số lượng Khách hàng không tham gia"),
    ).toBeVisible();

    const audienceFilter = page.getByRole("button", { name: /Đối tượng/i });
    await expect(audienceFilter).toBeVisible();
    await audienceFilter.click();
    const firstOption = page.getByRole("option", { name: "Ban chấp hành" });
    if (await firstOption.isVisible().catch(() => false)) {
      await firstOption.click();
    } else {
      await page.keyboard.press("Escape");
    }

    await page.getByRole("button", { name: "Đóng", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/activities/${createdEventId}$`));
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-04b: Xuất tệp CSV danh sách khách tham gia tại /activities/:id/participants", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "Xuất CSV chạy trên Desktop");
    const pageErrors = trackPageErrors(page);

    const title = e2eName("HoatDongCsv");
    await createActivityViaUi(page, title);
    expect(createdEventId).not.toBeNull();

    await page.goto(`/activities/${createdEventId}/participants`);
    await expect(
      page.getByRole("heading", { name: "Danh sách Khách hàng" }),
    ).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /Xuất file/i }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/i);
    const filePath = await download.path();
    expect(filePath).not.toBeNull();
    if (filePath) {
      const content = fs.readFileSync(filePath, "utf-8");
      expect(content.length).toBeGreaterThan(0);
      expect(content).toContain("Mã Khách hàng");
    }
    expect(pageErrors).toEqual([]);
  });

  test("E2E-HUY-04c (BUG-HUY-02): Tạo Hoạt động kèm khách ngoài hệ thống (> 50 ký tự) phải lưu thành công (eventId > 0)", async ({
    page,
  }, testInfo) => {
    testInfo.skip(!isDesktopViewport(page), "Kiểm tra lỗi BE guest chạy trên Desktop");
    testInfo.fail(
      true,
      "BUG-HUY-02: POST /api/Event kèm guest:<Họ tên>|<Email> dài > 50 ký tự trong eventOptions trả HTTP 200 nhưng eventId=0 và không lưu DB",
    );

    const title = e2eName("HoatDongExtGuest");
    await page.goto("/activities/new");
    await fillActivityForm(page, title);

    await page.getByRole("button", { name: "+ Thêm người nhận" }).click();
    await page.getByPlaceholder("Nhập họ và tên").first().fill("Khách mời E2E");
    await page
      .getByPlaceholder("Nhập email")
      .first()
      .fill(e2eEmail("guest"));

    const [postRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Event") &&
          !res.url().includes("/events/") &&
          res.request().method() === "POST",
      ),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);
    apiOrigin = extractApiOrigin(postRes);
    expect([200, 201]).toContain(postRes.status());

    const body = (await postRes.json()) as { eventId?: number };
    if (typeof body.eventId === "number" && body.eventId > 0) {
      createdEventId = body.eventId;
    }
    expect(body.eventId ?? 0).toBeGreaterThan(0);
  });
});
