import { test, expect, API, openPage, searchFor, selectOption, openRowMenu, cleanupOwned, type NganAudit } from "./ngan.fixtures";
import { e2eCode, e2eName, e2eEmail, e2ePhone } from "../../fixtures/testData";
import type { APIRequestContext } from "@playwright/test";
import fs from "fs";
import { parseCsv } from "../../../../utils/parseCsvCustomer";

test.use({ trace: "off", video: "off", screenshot: "off", channel: "chrome" });
test.setTimeout(90_000);
test.afterEach(cleanupOwned);

async function clubData(request: APIRequestContext) {
  const industries = await (await request.get(`${API}/api/Industry`)).json();
  const fields = await (await request.get(`${API}/api/Field`)).json();
  const markets = await (await request.get(`${API}/api/Market`)).json();
  const field = fields.find((item: { industryCode: string }) => industries.some((industry: { code: string }) => industry.code === item.industryCode));
  expect(field, "An existing industry/field pair is required").toBeTruthy();
  return { field, industry: industries.find((industry: { code: string }) => industry.code === field.industryCode), market: markets[0] };
}

async function arrangeClub(request: APIRequestContext, audit: NganAudit) {
  const categories = await clubData(request);
  const code = e2eCode("CLB");
  const payload = { code, nameVi: e2eName("Câu lạc bộ kết nối"), industry: categories.industry.code,
    field: categories.field.code, market: categories.market.code, contacts: [], members: [], isActive: true };
  audit.owned.push({ collection: "/api/Club", code });
  const created = await request.post(`${API}/api/Club`, { data: payload });
  expect(created.ok(), "Test club must be created before manipulating its links").toBeTruthy();
  const stored = await (await request.get(`${API}/api/Club/bycode/${code}`)).json();
  expect(stored).toMatchObject({ code, nameVi: payload.nameVi });
  return payload;
}

test("[E2E-NGAN-01] list, server data, code/name search, empty result, reset and pagination", async ({ page, request, audit }) => {
  const clubs = await (await request.get(`${API}/api/Club`)).json();
  expect(clubs.length).toBeGreaterThan(6);
  await openPage(page, "/clubs", /Danh sách câu lạc bộ/);
  await expect(page.getByText(clubs[0].nameVi, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await searchFor(page, clubs[0].code);
  await expect(page.getByRole("button", { name: "Mở menu hành động" })).toHaveCount(1);
  await expect(page.getByText(clubs[0].nameVi, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await searchFor(page, "KHONG_CO_TEST_NGAN_987654321");
  await expect(page.getByText("Không có dữ liệu phù hợp", { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await searchFor(page, "");
  await expect(page.getByRole("button", { name: "Trang sau", exact: true })).toBeEnabled();
  await page.getByRole("button", { name: "Trang sau", exact: true }).click();
  await expect(page.getByText(clubs[6].nameVi, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await searchFor(page, clubs[0].nameVi);
  await expect(page.getByText(clubs[0].nameVi, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Mở menu hành động" })).toHaveCount(1);
  await page.getByRole("button", { name: "Mở menu hành động" }).click();
  await page.getByRole("button", { name: "Chi tiết câu lạc bộ", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/clubs/${clubs[0].code}$`));
  await expect(page.getByRole("textbox", { name: "Tên Tiếng Việt", exact: false })).toHaveText(clubs[0].nameVi);
  expect(audit.pageErrors).toEqual([]);
});

test("[E2E-NGAN-01-PAGE] out-of-range URL page recovers to the actual final page", async ({ page, request }) => {
  const clubs = await (await request.get(`${API}/api/Club`)).json();
  await openPage(page, "/clubs?page=999", /Danh sách câu lạc bộ/);
  await expect(page.getByText(clubs[clubs.length - 1].nameVi, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Trang sau", exact: true })).toBeDisabled();
  await expect.poll(() => new URL(page.url()).searchParams.get("page")).toBe(String(Math.ceil(clubs.length / 6)));
});

test("[E2E-NGAN-02-REQUIRED] empty/whitespace club fields block POST and cancel preserves data", async ({ page, audit }) => {
  await openPage(page, "/clubs/new", /Thêm câu lạc bộ/);
  await page.getByRole("button", { name: "Thêm", exact: true }).click();
  await expect(page.getByText(/Vui lòng nhập hoặc chọn mã câu lạc bộ/i)).toBeVisible();
  await page.getByRole("textbox", { name: "Mã câu lạc bộ", exact: false }).fill("   ");
  await page.getByRole("textbox", { name: "Tên Tiếng Việt", exact: false }).fill("   ");
  await page.getByRole("button", { name: "Thêm", exact: true }).click();
  expect(audit.network.filter(item => item.method === "POST")).toHaveLength(0);
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Đồng ý", exact: true }).click();
  await expect(page).toHaveURL(/\/clubs$/);
});

test("[E2E-NGAN-02-FORMAT] incorrect email, phone and future date cannot be submitted", async ({ page, audit }) => {
  await openPage(page, "/clubs/new", /Thêm câu lạc bộ/);
  await page.getByRole("textbox", { name: "Email", exact: true }).fill("khong-phai-email");
  await expect(page.getByText(/Email không đúng định dạng/)).toBeVisible();
  await page.getByRole("textbox", { name: "Email", exact: true }).fill(e2eEmail("club"));
  await expect(page.getByText(/Email không đúng định dạng/)).toHaveCount(0);
  await page.getByRole("textbox", { name: "Số điện thoại", exact: false }).first().fill("123");
  await expect(page.getByText(/Số điện thoại Việt Nam không hợp lệ/)).toBeVisible();
  await page.locator('input[type="date"]').fill("2099-12-31");
  await page.getByRole("button", { name: "Thêm", exact: true }).click();
  await expect(page.getByText(/Ngày thành lập không được/)).toBeVisible();
  expect(audit.network.filter(item => item.method === "POST")).toHaveLength(0);
});

test("[E2E-NGAN-02-CREATE] full club payload is persisted and visible after reload", async ({ page, request, audit }) => {
  const categories = await clubData(request);
  const code = e2eCode("CLB");
  const nameVi = e2eName("Câu lạc bộ doanh nghiệp");
  const expected = { code, nameVi, nameEn: "Vietnam Business Connection", shortName: "VBCC",
    address: "25 Nguyễn Thị Minh Khai, Thành phố Hồ Chí Minh", taxCode: "0312345678", phone: e2ePhone(),
    email: e2eEmail("club"), website: "https://example.com", fanpage: "https://example.com/club",
    decision: "Quyết định thành lập câu lạc bộ", industry: categories.industry.code,
    field: categories.field.code, market: categories.market.code };
  audit.owned.push({ collection: "/api/Club", code });
  await openPage(page, "/clubs/new", /Thêm câu lạc bộ/);
  for (const [field, value] of Object.entries(expected)) {
    if (["industry", "field", "market"].includes(field)) continue;
    await page.locator(`input[name="${field}"]`).fill(value);
  }
  await selectOption(page, "Chọn ngành", categories.industry.name);
  await selectOption(page, "Chọn lĩnh vực", categories.field.name);
  await selectOption(page, "Chọn thị trường", categories.market.name);
  await page.locator('input[type="date"]').fill("2020-03-15");
  const [created] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === "/api/Club" && response.request().method() === "POST"),
    page.getByRole("button", { name: "Thêm", exact: true }).click(),
  ]);
  expect(created.ok()).toBeTruthy();
  expect(created.request().postDataJSON()).toMatchObject(expected);
  const stored = await (await request.get(`${API}/api/Club/bycode/${code}`)).json();
  expect.soft(stored).toMatchObject(expected);
  expect.soft(stored.foundedDate?.slice(0, 10), "Founded date must survive POST and GET").toBe("2020-03-15");
  await openPage(page, `/clubs/${code}`, /Chi tiết câu lạc bộ/);
  const labels = { nameVi: "Tên Tiếng Việt", nameEn: "Tên Tiếng Anh", shortName: "Tên viết tắt", address: "Địa chỉ", taxCode: "Mã số thuế", phone: "Số điện thoại", email: "Email", website: "Website", fanpage: "Fanpage", decision: "Quyết định thành lập" };
  for (const field of Object.keys(labels) as Array<keyof typeof labels>) {
    await expect(page.getByRole("textbox", { name: labels[field], exact: false }).first()).toHaveText(expected[field]);
  }
  expect(audit.pageErrors).toEqual([]);
});

test("[E2E-NGAN-03] all three club member tabs are reachable with the correct route", async ({ page, request, audit }) => {
  const clubs = await (await request.get(`${API}/api/Club`)).json();
  const code = clubs[0].code;
  await openPage(page, `/clubs/${code}/members/enterprise`, /Danh sách thành viên/);
  for (const tab of [{ name: "Thành viên cá nhân", route: "individual" }, { name: "Đối tác", route: "partner" }, { name: "Thành viên doanh nghiệp", route: "enterprise" }]) {
    await page.getByRole("link", { name: tab.name, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/clubs/${code}/members/${tab.route}$`));
    await expect(page.getByRole("heading", { name: "Danh sách thành viên", exact: true })).toBeVisible();
  }
  expect(audit.pageErrors).toEqual([]);
});

test("[E2E-NGAN-04] add own partner, exclude duplicate, cancel removal and remove only the link", async ({ page, request, audit }) => {
  const code = e2eCode("PARTNER");
  const memberName = e2eName("Thành viên đối tác");
  audit.owned.push({ collection: "/api/Partner", code, detail: "/api/Partner/partner" });
  const partner = await request.post(`${API}/api/Partner`, { data: { loginCode: code, fullName: memberName,
    email: e2eEmail("member"), phone: e2ePhone(), isInternational: false, isOperating: true } });
  expect(partner.ok()).toBeTruthy();
  expect(await (await request.get(`${API}/api/Partner/partner/${code}`)).json()).toMatchObject({ loginCode: code });
  const club = await arrangeClub(request, audit);
  await openPage(page, `/clubs/${club.code}/members/partner/new`, /Thêm thành viên/);
  await expect(page.getByRole("button", { name: "Thêm", exact: true })).toBeDisabled();
  await searchFor(page, memberName);
  await expect(page.getByText(memberName, { exact: true }).filter({ visible: true }).first()).toBeVisible({ timeout: 20000 });
  await page.locator(`input[type="checkbox"][value="${code}"]:visible`).check();
  await expect(page.getByText("Đã chọn 1 thành viên", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Thêm", exact: true }).click();
  await expect.poll(async () => {
    const stored = await (await request.get(`${API}/api/Club/bycode/${club.code}`)).json();
    return stored.members.map((member: string | { loginCode: string }) => typeof member === "string" ? member : member.loginCode);
  }).toContain(code);
  await openPage(page, `/clubs/${club.code}/members/partner`, /Danh sách thành viên/);
  await expect(page.getByText(memberName, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await openPage(page, `/clubs/${club.code}/members/partner/new`, /Thêm thành viên/);
  await searchFor(page, memberName);
  await expect(page.getByText("Không có thành viên phù hợp để thêm.", { exact: true }).filter({ visible: true }).first()).toBeVisible({ timeout: 20000 });
  await openPage(page, `/clubs/${club.code}/members/partner`, /Danh sách thành viên/);
  await expect(page.getByRole("button", { name: "Mở menu hành động" })).toHaveCount(1);
  await openRowMenu(page);
  await page.getByRole("button", { name: "Xóa khỏi câu lạc bộ", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Hủy", exact: true }).click();
  expect(audit.network.filter(item => item.method === "DELETE")).toHaveLength(0);
  await openRowMenu(page);
  await page.getByRole("button", { name: "Xóa khỏi câu lạc bộ", exact: true }).click();
  const [removed] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === `/api/Club/member/${club.code}/${code}` && response.request().method() === "DELETE"),
    page.getByRole("dialog").getByRole("button", { name: "Đồng ý", exact: true }).click(),
  ]);
  expect(removed.ok()).toBeTruthy();
  const after = await (await request.get(`${API}/api/Club/bycode/${club.code}`)).json();
  expect(after.members).toEqual([]);
  expect((await request.get(`${API}/api/Partner/partner/${code}`)).ok()).toBeTruthy();
  await openPage(page, `/clubs/${club.code}/members/partner/new`, /Thêm thành viên/);
  await searchFor(page, memberName);
  await expect(page.getByText(memberName, { exact: true }).filter({ visible: true }).first()).toBeVisible({ timeout: 20000 });
});

test("[E2E-NGAN-02-DELETE] cancel deletion sends no DELETE; confirm removes only the owned club", async ({ page, request, audit }) => {
  const club = await arrangeClub(request, audit);
  await openPage(page, "/clubs", /Danh sách câu lạc bộ/);
  await searchFor(page, club.code);
  await expect(page.getByRole("button", { name: "Mở menu hành động" })).toHaveCount(1);
  await openRowMenu(page);
  await page.getByRole("button", { name: "Xóa", exact: true }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Hủy", exact: true }).click();
  expect(audit.network.filter(item => item.method === "DELETE")).toHaveLength(0);
  expect((await request.get(`${API}/api/Club/bycode/${club.code}`)).ok()).toBeTruthy();
  await openRowMenu(page);
  await page.getByRole("button", { name: "Xóa", exact: true }).click();
  const [deleted] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === `/api/Club/${club.code}` && response.request().method() === "DELETE"),
    page.getByRole("dialog").getByRole("button", { name: "Đồng ý", exact: true }).click(),
  ]);
  expect(deleted.ok()).toBeTruthy();
  await expect(page.getByText(club.nameVi, { exact: true })).toHaveCount(0);
  const remaining = await (await request.get(`${API}/api/Club`)).json();
  expect(remaining.some((item: { code: string }) => item.code === club.code)).toBe(false);
});

test("[E2E-NGAN-02-CONTACTS] club with a valid contact and founded date can be saved and reloaded", async ({ page, request, audit }) => {
  const categories = await clubData(request);
  const code = e2eCode("CLB");
  const name = e2eName("Câu lạc bộ có liên hệ");
  const contactEmail = e2eEmail("contact");
  audit.owned.push({ collection: "/api/Club", code });
  await openPage(page, "/clubs/new", /Thêm câu lạc bộ/);
  await selectOption(page, "Chọn ngành", categories.industry.name);
  await selectOption(page, "Chọn lĩnh vực", categories.field.name);
  await selectOption(page, "Chọn thị trường", categories.market.name);
  await page.getByRole("textbox", { name: "Mã câu lạc bộ", exact: false }).fill(code);
  await page.getByRole("textbox", { name: "Tên Tiếng Việt", exact: false }).fill(name);
  await page.locator('input[type="date"]').fill("2021-06-20");
  await page.locator('input[name="contacts.0.fullName"]').fill(e2eName("Người phụ trách"));
  await page.locator('input[name="contacts.0.position"]').fill("Điều phối viên");
  await page.locator('input[name="contacts.0.phone"]').fill(e2ePhone());
  await page.locator('input[name="contacts.0.email"]').fill(contactEmail);
  const [created] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === "/api/Club" && response.request().method() === "POST"),
    page.getByRole("button", { name: "Thêm", exact: true }).click(),
  ]);
  expect(created.ok()).toBeTruthy();
  const stored = await (await request.get(`${API}/api/Club/bycode/${code}`)).json();
  expect.soft(stored.foundedDate?.slice(0, 10)).toBe("2021-06-20");
  expect.soft(stored.contacts).toEqual(expect.arrayContaining([expect.objectContaining({ email: contactEmail, position: "Điều phối viên" })]));
  await openPage(page, `/clubs/${code}`, /Chi tiết câu lạc bộ/);
  await expect(page.getByRole("textbox", { name: "Email", exact: false }).filter({ hasText: contactEmail })).toBeVisible();
});

test("[E2E-NGAN-04-MULTI] selection survives paging/search; select-all toggles; cancel adds no members", async ({ page, request, audit }) => {
  const club = await arrangeClub(request, audit);
  await openPage(page, `/clubs/${club.code}/members/enterprise/new`, /Thêm thành viên/);
  const rows = page.getByRole("checkbox", { name: "Chọn", exact: true });
  await expect(rows).toHaveCount(6, { timeout: 20000 });
  const firstCode = await rows.first().getAttribute("value");
  await rows.first().check();
  await expect(page.getByText("Đã chọn 1 thành viên", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Trang sau", exact: true }).click();
  await rows.first().check();
  await expect(page.getByText("Đã chọn 2 thành viên", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Trang trước", exact: true }).click();
  await expect(page.locator(`input[type="checkbox"][value="${firstCode}"]:visible`)).toBeChecked();
  await searchFor(page, "KHONG_CO_TEST_NGAN_987654321");
  await expect(page.getByText("Không có thành viên phù hợp để thêm.", { exact: true }).filter({ visible: true }).first()).toBeVisible();
  await expect(page.getByText("Đã chọn 2 thành viên", { exact: true })).toBeVisible();
  await searchFor(page, "");
  await expect(rows).toHaveCount(6, { timeout: 20000 });
  const all = page.getByRole("checkbox", { name: /^(Tất cả|Chọn tất cả)$/ });
  await all.check();
  for (const row of await rows.all()) await expect(row).toBeChecked();
  await all.uncheck();
  for (const row of await rows.all()) await expect(row).not.toBeChecked();
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  const stored = await (await request.get(`${API}/api/Club/bycode/${club.code}`)).json();
  expect(stored.members).toEqual([]);
  expect(audit.network.filter(item => new URL(item.url).pathname.startsWith("/api/Club/member/"))).toHaveLength(0);
});

test("[E2E-NGAN-08-CLUB] club CSV headers and every data row have the same column count", async ({ page }, info) => {
  await openPage(page, "/clubs", /Danh sách câu lạc bộ/);
  await expect(page.getByRole("button", { name: "Mở menu hành động" }).first()).toBeVisible();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Xuất file (.csv)", exact: true }).click(),
  ]);
  const file = info.outputPath("clubs.csv");
  await download.saveAs(file);
  const rows = parseCsv(fs.readFileSync(file, "utf8"));
  expect(rows.length).toBeGreaterThan(1);
  expect(rows[0][0]).toBe("STT");
  expect(rows.slice(1).every(row => row.length === rows[0].length), "Exported values must align with their headers").toBe(true);
});

test("[E2E-NGAN-02-SELECT] the industry dropdown stays open after a long valid club name loses focus", async ({ page, audit }) => {
  await openPage(page, "/clubs/new", /Thêm câu lạc bộ/);
  await page.getByRole("textbox", { name: "Tên Tiếng Việt", exact: false }).fill(e2eName("Câu lạc bộ kết nối doanh nghiệp Việt Nam và quốc tế"));
  const select = page.getByRole("button", { name: "Chọn ngành", exact: true });
  await select.scrollIntoViewIfNeeded();
  await select.click();
  await expect(select).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("option").first()).toBeVisible();
  expect(audit.network.filter(item => item.method !== "GET")).toHaveLength(0);
});

test("[E2E-NGAN-01-FILTER] field/market filters combine and reset without losing available clubs", async ({ page, request }) => {
  const clubs = await (await request.get(`${API}/api/Club`)).json();
  const fields = await (await request.get(`${API}/api/Field`)).json();
  const markets = await (await request.get(`${API}/api/Market`)).json();
  const club = clubs.find((record: { field: string; market: string }) => fields.some((field: { code: string }) => field.code === record.field)
    && markets.some((market: { code: string }) => market.code === record.market));
  expect(club).toBeTruthy();
  await openPage(page, "/clubs", /Danh sách câu lạc bộ/);
  await selectOption(page, "Lĩnh vực", fields.find((field: { code: string }) => field.code === club.field).name);
  await selectOption(page, "Thị trường", markets.find((market: { code: string }) => market.code === club.market).name);
  await expect(page.getByText(club.nameVi, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  const expected = clubs.filter((record: { field: string; market: string }) => record.field === club.field && record.market === club.market);
  await expect(page.getByRole("button", { name: "Mở menu hành động", exact: true })).toHaveCount(Math.min(6, expected.length));
  await selectOption(page, "Lĩnh vực", "Tất cả");
  await selectOption(page, "Thị trường", "Tất cả");
  await expect(page.getByRole("button", { name: "Mở menu hành động", exact: true })).toHaveCount(6);
});
