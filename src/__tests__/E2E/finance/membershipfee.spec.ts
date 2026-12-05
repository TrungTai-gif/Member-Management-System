import { expect, test } from "@playwright/test";

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test.describe("Quản lý Hội phí (E2E-HUONG-07 -> E2E-HUONG-08)", () => {
  test("E2E-HUONG-07: Danh sách Hội phí (/membership-fees), lọc trạng thái, tìm kiếm & xem chi tiết", async ({
    page,
    isMobile,
  }) => {
    const [listRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Payment") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      page.goto("/membership-fees"),
    ]);
    expect(listRes.ok()).toBeTruthy();

    await expect(
      page.getByRole("heading", { name: "Quản lý hội phí" }),
    ).toBeVisible();

    // 1. Kiểm tra bộ lọc Trạng thái (lọc client-side, không gọi lại API)
    const statusFilter = page.getByRole("button", { name: /Trạng thái/i });
    if (await statusFilter.isVisible().catch(() => false)) {
      await statusFilter.click();
      const completedOption = page.getByRole("option", {
        name: "Đã hoàn thành",
      });
      if (await completedOption.isVisible().catch(() => false)) {
        await completedOption.click();
        await expect(
          page.getByRole("heading", { name: "Quản lý hội phí" }),
        ).toBeVisible();

        await statusFilter.click();
        await page.getByRole("option").first().click();
      }
    }

    // 2. Mở modal Chi tiết hội phí của dòng đầu tiên
    const detailButtons = page.getByRole("button", { name: /Chi tiết/i });
    const firstDetailBtn = isMobile
      ? detailButtons.last()
      : detailButtons.first();

    if (await firstDetailBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await firstDetailBtn.click();
      await expect(page.getByText("Chi tiết hội phí")).toBeVisible();
      await page.getByRole("button", { name: "Đóng", exact: true }).click();
    }

    // 3. Tìm kiếm theo từ khóa
    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill("Nguyễn");
    await searchInput.press("Enter");
    await expect(
      page.getByRole("heading", { name: "Quản lý hội phí" }),
    ).toBeVisible();
  });

  test("E2E-HUONG-08: Validate & Ghi nhận thanh toán hội phí thật (POST /api/Payment), reload F5 & kiểm tra đồng bộ lịch sử", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "E2E-HUONG-08 chỉ kiểm thử trên Desktop");

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Payment") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      page.goto("/membership-fees"),
    ]);

    await expect(
      page.getByRole("heading", { name: "Quản lý hội phí" }),
    ).toBeVisible();

    // 1. Lọc "Chưa hoàn thành" (lọc client-side)
    const statusFilter = page.getByRole("button", { name: /Trạng thái/i });
    await statusFilter.click();
    const unpaidOption = page.getByRole("option", { name: "Chưa hoàn thành" });
    if (await unpaidOption.isVisible({ timeout: 3000 }).catch(() => false)) {
      await unpaidOption.click();
    }

    const firstDataRow = page.getByRole("row").nth(1);
    await expect(firstDataRow).toBeVisible();
    const firstRowText = (await firstDataRow.textContent())?.trim() ?? "";
    test.skip(
      !firstRowText || /Không có dữ liệu/i.test(firstRowText),
      "Staging không còn bản ghi hội phí 'Chưa hoàn thành' để kiểm thử.",
    );

    const unpaidMemberName = (
      await firstDataRow.getByRole("cell").nth(1).textContent()
    )?.trim();

    // 2. Mở modal Thêm mới
    await page.getByRole("button", { name: "Thêm mới" }).click();
    await expect(page.getByText("Thêm hội phí")).toBeVisible();

    // 3. Kiểm tra validation khi submit rỗng
    const submitModalBtn = page.getByRole("button", {
      name: "Thêm",
      exact: true,
    });
    await submitModalBtn.click();
    await expect(
      page.getByText("Vui lòng chọn thành viên.").first(),
    ).toBeVisible();
    await expect(
      page.getByText("Vui lòng chọn ngày đóng hợp lệ."),
    ).toBeVisible();
    await expect(
      page.getByText("Vui lòng chọn năm hội phí cần đóng."),
    ).toBeVisible();

    // 4. Chọn thành viên đang nợ phí trong combobox Tên Khách hàng
    const memberCombo = page.getByRole("combobox", {
      name: "Tên Khách hàng",
    });
    await memberCombo.click();
    if (unpaidMemberName) {
      await memberCombo.fill(unpaidMemberName);
    }

    const targetOption = unpaidMemberName
      ? page
          .getByRole("option", {
            name: new RegExp(escapeRegExp(unpaidMemberName)),
          })
          .first()
      : page.getByRole("option").first();

    await expect(targetOption).toBeVisible({ timeout: 5000 });
    const selectedLabel = (await targetOption.textContent())?.trim() ?? "";

    const [yearNotPayRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Payment/yearnotpay/") &&
          res.request().method() === "GET",
      ),
      targetOption.click(),
    ]);
    expect(yearNotPayRes.ok()).toBeTruthy();

    // Bắt memberId từ URL /api/Payment/yearnotpay/{memberId} để đối chiếu /fee-history
    const memberIdMatch = yearNotPayRes
      .url()
      .match(/\/yearnotpay\/([^/?#]+)/);
    const memberId = memberIdMatch?.[1];

    // 5. Tick chọn 1 năm chưa đóng, nhập ngày đóng & nội dung rồi bấm Thêm
    const yearCheckbox = page
      .getByRole("checkbox", { name: /Năm \d{4}/i })
      .first();
    await expect(yearCheckbox).toBeVisible({ timeout: 5000 });
    const paidYearText =
      (await yearCheckbox.getAttribute("aria-label")) ??
      (await yearCheckbox.locator("..").textContent()) ??
      "";
    const paidYear = paidYearText.match(/\d{4}/)?.[0];

    await yearCheckbox.click();
    await expect(page.getByLabel("Tổng tiền hội phí")).not.toHaveText("0đ");

    const todayISO = new Date().toISOString().slice(0, 10);
    await page.getByLabel(/Ngày đóng/i).fill(todayISO);
    await page
      .getByPlaceholder("Nhập nội dung")
      .fill("[E2E-DEVHUONG] Đóng hội phí tự động");

    const [postPaymentRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Payment") &&
          res.request().method() === "POST",
      ),
      submitModalBtn.click(),
    ]);
    expect(postPaymentRes.ok()).toBeTruthy();

    await expect(
      page.getByText("Đã thêm hội phí thành công."),
    ).toBeVisible();

    // 6. Reload F5, đổi bộ lọc Trạng thái sang "Tất cả" rồi tìm lại thành viên vừa đóng phí
    const memberNameOnly =
      unpaidMemberName || selectedLabel.replace(/\s*\([^)]+\)\s*$/, "");

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Payment") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      page.reload(),
    ]);
    await expect(page.getByRole("row").nth(1)).toBeVisible();

    const statusFilterAfterReload = page.getByRole("button", {
      name: /Trạng thái/i,
    });
    await statusFilterAfterReload.click();
    await page.getByRole("option").first().click();

    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill(memberNameOnly);
    await searchInput.press("Enter");

    const updatedMemberRow = page
      .getByRole("row", { name: new RegExp(escapeRegExp(memberNameOnly)) })
      .first();
    await expect(updatedMemberRow).toBeVisible({ timeout: 10000 });

    // 7. Mở Chi tiết hội phí & đối chiếu đồng bộ trang /fee-history của hội viên
    await updatedMemberRow.getByRole("button", { name: /Chi tiết/i }).click();
    await expect(page.getByText("Chi tiết hội phí")).toBeVisible();
    if (paidYear) {
      await expect(page.getByText(paidYear).first()).toBeVisible();
    }
    await page.getByRole("button", { name: "Đóng", exact: true }).click();

    if (memberId) {
      await page.goto(`/customers/enterprise/${memberId}/fee-history`);
      await expect(
        page.getByRole("heading", { name: "Lịch sử đóng hội phí" }),
      ).toBeVisible();
      if (paidYear) {
        await expect(page.getByText(paidYear).first()).toBeVisible();
      }
    }
  });
});