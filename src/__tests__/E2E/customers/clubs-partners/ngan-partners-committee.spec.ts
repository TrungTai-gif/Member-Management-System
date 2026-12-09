import fs from "fs";
import { test, expect, API, openPage, searchFor, openRowMenu, cleanupOwned, selectOption } from "./ngan.fixtures";
import { e2eCode, e2eName, e2eEmail, e2ePhone } from "../../fixtures/testData";

test.use({ trace: "off", video: "off", screenshot: "off", channel: "chrome" });
test.setTimeout(90_000);
test.afterEach(cleanupOwned);

test("[E2E-NGAN-05-READ] committee list/detail display real data and history pages finish loading without API errors", async ({ page, request, audit }) => {
  const response = await request.get(`${API}/api/Member/members/0/0`, { params: { searchText: "___@_@___", pageNumber: 1, pageSize: 6 } });
  expect(response.ok()).toBeTruthy();
  const members = await response.json();
  expect(members.length).toBeGreaterThan(0);
  const code = members[0].loginCode;
  await openPage(page, "/customers", /Danh sách khách hàng/);
  await expect(page.getByText(members[0].fullName, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await openPage(page, `/customers/committee-members/${code}`);
  await expect(page.getByRole("textbox", { name: "Mã đăng nhập", exact: false })).toHaveText(code);
  for (const route of ["fee-history", "sponsor-history"]) {
    await openPage(page, `/customers/committee-members/${code}/${route}`);
    await expect(page.getByRole("heading").first()).toBeVisible();
    await expect(page.getByText(/Đang tải/).filter({ visible: true }).first()).toHaveCount(0, { timeout: 20000 });
    await expect(page.getByText(/Không thể tải|Lấy .* thất bại|Không tìm thấy/).filter({ visible: true }).first()).toHaveCount(0);
  }
  expect(audit.network.filter(item => item.status >= 400)).toEqual([]);
  expect(audit.pageErrors).toEqual([]);
});

test("[E2E-NGAN-05-VALIDATION] empty committee form and malformed email do not send POST", async ({ page, audit }) => {
  await openPage(page, "/customers/committee-members/create");
  await page.getByRole("button", { name: /^(Thêm|Lưu)$/ }).click();
  await expect(page.getByText(/Vui lòng/).filter({ visible: true }).first()).toBeVisible();
  await page.locator('input[name="email"]').fill("sai-dinh-dang");
  await page.getByRole("button", { name: /^(Thêm|Lưu)$/ }).click();
  await expect(page.getByText(/Email không đúng định dạng/)).toBeVisible();
  expect(audit.network.filter(item => item.method === "POST")).toHaveLength(0);
  await page.getByRole("button", { name: /^(Hủy|Huỷ|Đóng)$/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Đồng ý", exact: true }).click();
  await expect(page).toHaveURL(/\/customers$/);
});

test("[E2E-NGAN-07-VALIDATION] both partner types validate required fields and invalid email without POST", async ({ page, audit }) => {
  await openPage(page, "/customers/partners/create", /Thêm đối tác/);
  await page.getByRole("button", { name: "Thêm", exact: true }).click();
  await expect(page.getByText(/Vui lòng/).filter({ visible: true }).first()).toBeVisible();
  await page.getByText("Đối tác cá nhân", { exact: true }).click();
  await expect(page.getByRole("radio", { name: "Đối tác cá nhân", exact: true })).toBeChecked();
  await page.getByRole("button", { name: "Thêm", exact: true }).click();
  await expect(page.getByText(/Vui lòng nhập Mã đối tác/)).toBeVisible();
  await page.locator('input[name="email"]').fill("sai-email");
  await page.getByRole("button", { name: "Thêm", exact: true }).click();
  await expect(page.getByText(/Email không đúng định dạng/)).toBeVisible();
  expect(audit.network.filter(item => item.method === "POST")).toHaveLength(0);
});

for (const kind of ["individual", "company"] as const) {
  test(`[E2E-NGAN-07-${kind.toUpperCase()}] partner CRUD persists changes and deletion cancellation is safe`, async ({ page, request, audit }) => {
    const code = e2eCode("PT");
    const name = e2eName(kind === "individual" ? "Đối tác cá nhân" : "Doanh nghiệp đối tác");
    const email = e2eEmail("partner");
    const api = kind === "individual" ? "/api/Partner" : "/api/Partner/customer/partner";
    const detail = kind === "individual" ? "/api/Partner/partner" : "/api/Partner/customer";
    audit.owned.push({ collection: api, code, detail });
    await openPage(page, "/customers/partners/create", /Thêm đối tác/);
    if (kind === "individual") {
      await page.getByText("Đối tác cá nhân", { exact: true }).click();
      await page.locator('input[name="loginCode"]').fill(code);
      await page.locator('input[name="fullName"]').fill(name);
      await page.locator('input[name="email"]').fill(email);
      await page.locator('input[name="phone"]').fill(e2ePhone());
      await page.getByText("Nam", { exact: true }).click();
    } else {
      for (const [field, value] of Object.entries({ loginCode: code, companyNameVi: name,
        headquartersAddress: "28 Nguyễn Đình Chiểu, Thành phố Hồ Chí Minh", leaderEmail: email,
        contactEmail: e2eEmail("contact"), companyPhone: e2ePhone() })) {
        await page.locator(`input[name="${field}"]`).fill(value);
      }
      await page.getByText("Việt Nam", { exact: true }).click();
      await page.locator("label").filter({ has: page.locator('input[name="contactGender"][value="female"]') }).click();
    }
    const [created] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === api && response.request().method() === "POST"),
      page.getByRole("button", { name: "Thêm", exact: true }).click(),
    ]);
    expect(created.ok()).toBeTruthy();
    await expect(page).not.toHaveURL(/\/create$/);
    expect(created.request().postDataJSON()).toMatchObject({ loginCode: code });
    const stored = await (await request.get(`${API}${detail}/${code}`)).json();
    expect(stored).toMatchObject(kind === "individual" ? { loginCode: code, fullName: name, email } : { loginCode: code, nameVi: name, leaderEmail: email });
    await openPage(page, `/customers/partners/${code}/detail`, /Chi tiết đối tác/);
    const nameInput = page.getByRole("textbox", { name: kind === "individual" ? "Họ và tên" : "Tên doanh nghiệp (Tiếng Việt)", exact: false }).first();
    await expect(nameInput).toHaveText(name);
    await page.getByRole("button", { name: "Chỉnh sửa", exact: true }).click();
    const updatedName = `${name} cập nhật`;
    await nameInput.fill(updatedName);
    const [updated] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === `${api}/${code}` && response.request().method() === "PUT"),
      page.getByRole("button", { name: "Lưu", exact: true }).click(),
    ]);
    expect(updated.ok()).toBeTruthy();
    await expect(page).not.toHaveURL(/\/edit$/);
    await expect.poll(async () => (await request.get(`${API}${detail}/${code}`)).json()).toMatchObject(kind === "individual" ? { fullName: updatedName } : { nameVi: updatedName });
    await openPage(page, `/customers/partners/${code}/detail`, /Chi tiết đối tác/);
    await expect(nameInput).toHaveText(updatedName);
    await openPage(page, "/customers/partners", /Danh sách đối tác/);
    await searchFor(page, updatedName);
    await expect(page.getByRole("button", { name: "Mở menu hành động" })).toHaveCount(1);
    await openRowMenu(page);
    await page.getByRole("button", { name: "Xóa", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Hủy", exact: true }).click();
    expect(audit.network.filter(item => item.method === "DELETE")).toHaveLength(0);
    await openRowMenu(page);
    await page.getByRole("button", { name: "Xóa", exact: true }).click();
    const [deleted] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === `${api}/${code}` && response.request().method() === "DELETE"),
      page.getByRole("dialog").getByRole("button", { name: "Đồng ý", exact: true }).click(),
    ]);
    expect(deleted.ok()).toBeTruthy();
    const after = await request.get(`${API}${detail}/${code}`);
    const missing = await after.json().catch(() => null);
    expect(after.status() === 404 || (after.ok() && (missing === null || missing.loginCode === ""))).toBeTruthy();
    await expect(page.getByText(updatedName, { exact: true })).toHaveCount(0);
    expect(audit.pageErrors).toEqual([]);
  });
}

test("[E2E-NGAN-07-LIST] partner keyword search, no result, reset and paging use the same count criteria", async ({ page, audit }) => {
  await openPage(page, "/customers/partners", /Danh sách đối tác/);
  await expect(page.getByRole("button", { name: "Trang sau", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Trang sau", exact: true }).click();
  await expect.poll(() => new URL(page.url()).searchParams.get("page")).toBe("2");
  await searchFor(page, "KHONG_CO_TEST_NGAN_987654321");
  await expect(page.getByText(/Không có dữ liệu/).filter({ visible: true }).first()).toBeVisible();
  await expect.poll(() => audit.network.filter(item => item.url.includes("searchText=KHONG_CO_TEST_NGAN"))).not.toHaveLength(0);
  const queries = audit.network.filter(item => item.url.includes("searchText=KHONG_CO_TEST_NGAN"));
  expect(queries.some(item => item.url.includes("/count/"))).toBeTruthy();
  expect(queries.some(item => item.url.includes("/partners/1/6/"))).toBeTruthy();
  await searchFor(page, "");
  await expect(page.getByRole("button", { name: "Trang sau", exact: true })).toBeEnabled();
  expect(audit.pageErrors).toEqual([]);
});

test("[E2E-NGAN-08] partner CSV is downloaded with nonempty Vietnamese headers", async ({ page }, info) => {
  await openPage(page, "/customers/partners", /Danh sách đối tác/);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Xuất file (.csv)", exact: true }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.csv$/i);
  const file = info.outputPath("partners.csv");
  await download.saveAs(file);
  const content = fs.readFileSync(file, "utf8");
  expect(content.length).toBeGreaterThan(50);
  expect(content).toContain("STT");
  expect(content).toMatch(/(Mã|Tên)/);
  expect(await download.failure()).toBeNull();
});

test("[E2E-NGAN-07-FILTER] partner type/region filters send matching list/count parameters and reset", async ({ page, audit }) => {
  await openPage(page, "/customers/partners", /Danh sách đối tác/);
  await selectOption(page, "Loại đối tác", "Đối tác doanh nghiệp");
  const [filtered] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === "/api/Partner/partners/1/6/1/2"),
    selectOption(page, "Phân loại", "Việt Nam"),
  ]);
  expect(filtered.ok()).toBeTruthy();
  const rows = await filtered.json();
  expect(Array.isArray(rows)).toBe(true);
  await expect.poll(() => audit.network.some(item => new URL(item.url).pathname === "/api/Partner/partners/count/1/2" && item.status === 200)).toBe(true);
  if (rows.length) {
    await expect(page.getByText(rows[0].loginCode, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  } else await expect(page.getByText(/Không có dữ liệu/).filter({ visible: true }).first()).toBeVisible();
  const beforeReset = audit.network.length;
  await selectOption(page, "Loại đối tác", "Tất cả");
  await selectOption(page, "Phân loại", "Tất cả");
  await expect.poll(() => audit.network.slice(beforeReset).some(item => new URL(item.url).pathname === "/api/Partner/partners/1/6/0/0" && item.status === 200)).toBe(true);
  await expect.poll(() => audit.network.slice(beforeReset).some(item => new URL(item.url).pathname === "/api/Partner/partners/count/0/0" && item.status === 200)).toBe(true);
  await expect(page.getByRole("button", { name: "Trang sau", exact: true })).toBeEnabled();
});
