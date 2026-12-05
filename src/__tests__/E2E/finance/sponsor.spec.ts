import { expect, test } from "@playwright/test";

const escapeRegExp = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

test.describe("Quản lý Tài trợ (E2E-HUONG-09 -> E2E-HUONG-10)", () => {
  let createdSponsor: {
    productName: string;
    createdId?: string;
  } | null = null;

  test.afterEach(async ({ page }) => {
    if (!createdSponsor) return;

    const target = createdSponsor;
    createdSponsor = null;

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Sponsor/admin/") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      page.goto("/sponsors"),
    ]);

    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill(target.productName);

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Sponsor/admin/") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      searchInput.press("Enter"),
    ]);

    const deleteBtn = target.createdId
      ? page.getByRole("button", {
          name: new RegExp(`Xóa tài trợ ${escapeRegExp(target.createdId)}$`),
        })
      : page
          .getByRole("row", {
            name: new RegExp(escapeRegExp(target.productName)),
          })
          .getByRole("button", { name: /Xóa/i })
          .first();

    if (await deleteBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await deleteBtn.click();
      await page.getByRole("button", { name: "Đồng ý", exact: true }).click();
      await expect(
        page.getByText("Đã xóa tài trợ thành công."),
      ).toBeVisible();
    }
  });

  test("E2E-HUONG-09: Danh sách Nhà tài trợ (/sponsors), tìm kiếm & xem chi tiết", async ({
    page,
    isMobile,
  }) => {
    const [listRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Sponsor/admin/") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      page.goto("/sponsors"),
    ]);
    expect(listRes.ok()).toBeTruthy();

    await expect(
      page.getByRole("heading", { name: /tài trợ/i }),
    ).toBeVisible();

    const detailButtons = page.getByRole("button", { name: /Chi tiết/i });
    const firstDetailBtn = isMobile
      ? detailButtons.last()
      : detailButtons.first();

    if (await firstDetailBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await firstDetailBtn.click();
      await expect(
        page.getByRole("button", { name: "Đóng", exact: true }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Đóng", exact: true }).click();
    }

    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill("Laptop");
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Sponsor/admin/") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      searchInput.press("Enter"),
    ]);

    await expect(
      page.getByRole("heading", { name: /tài trợ/i }),
    ).toBeVisible();
  });

  test("E2E-HUONG-10: Validate & Thêm mới khoản tài trợ, reload F5 kiểm tra & tự động dọn dẹp", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "E2E-HUONG-10 chỉ kiểm thử trên Desktop");

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Sponsor/admin/") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      page.goto("/sponsors"),
    ]);

    await expect(
      page.getByRole("heading", { name: /tài trợ/i }),
    ).toBeVisible();

    // 1. Mở modal Thêm mới
    await page.getByRole("button", { name: "Thêm mới" }).click();
    await expect(page.getByText("Thêm tài trợ")).toBeVisible();

    const submitModalBtn = page.getByRole("button", {
      name: "Thêm",
      exact: true,
    });

    // 2. Kiểm tra validation khi submit rỗng
    await submitModalBtn.click();
    await expect(
      page.getByText("Vui lòng chọn người tài trợ."),
    ).toBeVisible();

    // 3. Chọn người tài trợ đầu tiên trong combobox
    const sponsorCombo = page.getByRole("combobox", {
      name: "Người tài trợ (Tên Khách hàng)",
    });
    await sponsorCombo.click();

    const firstOption = page.getByRole("option").first();
    await expect(firstOption).toBeVisible({ timeout: 5000 });
    await firstOption.click();

    // 4. Nhập thông tin khoản tài trợ với Ngày tài trợ là hôm nay (nằm trong bộ lọc tháng mặc định)
    const suffix = Date.now().toString().slice(-5);
    const uniqueProduct = `[E2E-DEVHUONG] Thiết bị ${suffix}`;
    const todayISO = new Date().toISOString().slice(0, 10); // YYYY-MM-DD
    createdSponsor = { productName: uniqueProduct };

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel(/Ngày tài trợ/i).fill(todayISO);
    await page
      .getByPlaceholder("Nhập nội dung")
      .fill(`[E2E-DEVHUONG] Tài trợ tự động ${suffix}`);
    await page.getByPlaceholder("Nhập sản phẩm tài trợ").fill(uniqueProduct);
    await page.getByPlaceholder("Nhập đơn vị").fill("Bộ");
    await page.getByPlaceholder("Nhập đơn giá").fill("5000000");
    await page.getByPlaceholder("Nhập số lượng").fill("2");

    await expect(page.getByLabel("Thành tiền")).toHaveText(/10\.000\.000/);

    const [createRes] = await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Sponsor") &&
          res.request().method() === "POST",
      ),
      submitModalBtn.click(),
    ]);
    expect(createRes.ok()).toBeTruthy();

    const createdBody = (await createRes.json().catch(() => null)) as {
      id?: number | string;
    } | null;
    if (createdBody?.id !== undefined && createdBody?.id !== null) {
      createdSponsor.createdId = String(createdBody.id);
    }

    await expect(
      page.getByText("Đã thêm tài trợ thành công."),
    ).toBeVisible();

    // 5. Reload F5, chờ API tải danh sách xong rồi mới tìm theo Sản phẩm tài trợ
    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Sponsor/admin/") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      page.reload(),
    ]);

    const searchInput = page.getByPlaceholder("Từ khóa");
    await searchInput.fill(uniqueProduct);

    await Promise.all([
      page.waitForResponse(
        (res) =>
          res.url().includes("/api/Sponsor/admin/") &&
          res.request().method() === "GET" &&
          res.status() === 200,
      ),
      searchInput.press("Enter"),
    ]);

    await expect(
      page.getByRole("cell", {
        name: new RegExp(escapeRegExp(uniqueProduct)),
      }),
    ).toBeVisible();
  });
});