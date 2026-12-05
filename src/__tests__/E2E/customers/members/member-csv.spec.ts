import fs from "fs";
import { expect, test } from "@playwright/test";

test.describe("Xuất & Nhập CSV Hội viên (E2E-HUONG-06)", () => {
  test("E2E-HUONG-06: Xuất file CSV danh sách Hội viên Doanh nghiệp, cảnh báo khi rỗng & upload file CSV", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "E2E-HUONG-06 chỉ kiểm thử trên Desktop");

    // 1. Mở trang Danh sách Khách hàng Doanh nghiệp
    const [listRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/EnterpriseCustomer") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      page.goto("/customers/enterprise"),
    ]);
    expect(listRes.ok()).toBeTruthy();

    await expect(
      page.getByRole("heading", { name: "Danh sách khách hàng" }),
    ).toBeVisible();

    // 2. Xuất file CSV khi danh sách có dữ liệu & kiểm tra nội dung file tải về
    const exportBtn = page.getByRole("button", { name: "Xuất file (.csv)" });
    await expect(exportBtn).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      exportBtn.click(),
    ]);

    expect(download.suggestedFilename()).toMatch(/\.csv$/i);
    await expect(
      page.getByText("Xuất file CSV thành công!"),
    ).toBeVisible();

    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    if (filePath) {
      const csvContent = fs.readFileSync(filePath, "utf-8");
      expect(csvContent.length).toBeGreaterThan(0);
      expect(csvContent).toContain("Mã Khách hàng");
      expect(csvContent).toContain("Tên khách hàng");
    }

    // 3. Upload file CSV mẫu qua input[type="file"] -> xác nhận phản hồi UI & không lỗi 500
    const serverErrors: string[] = [];
    page.on("response", (res) => {
      if (res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`);
      }
    });

    await expect(
      page.getByRole("button", { name: "Tải file lên" }),
    ).toBeVisible();

    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "e2e_enterprises_sample.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(
        "MaKhachHang,TenKhachHang\nE2E_CSV_01,[E2E-DEVHUONG] Doanh Nghiep CSV",
        "utf-8",
      ),
    });

    await expect(
      page.getByText("Tính năng đang phát triển"),
    ).toBeVisible();

    // 4. Lọc danh sách rỗng và bấm Xuất file CSV -> kiểm tra cảnh báo không có dữ liệu
    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill("KHONG_TON_TAI_E2E_99999");
    await searchInput.press("Enter");

    await expect(
      page.getByText("Không có dữ liệu phù hợp").first(),
    ).toBeVisible();

    await exportBtn.click();
    await expect(
      page.getByText("Không có dữ liệu để xuất!"),
    ).toBeVisible();

    expect(serverErrors).toEqual([]);
  });
});