import { test, expect, API, openPage, searchFor, selectOption, cleanupOwned } from "../customers/clubs-partners/ngan.fixtures";
import { e2eCode, e2eName } from "../fixtures/testData";

test.use({ trace: "off", video: "off", screenshot: "off", channel: "chrome" });
test.setTimeout(90_000);
test.afterEach(cleanupOwned);

const categories = [
  { id: "09", api: "/api/Industry", route: "/settings/categories", label: "ngành", name: "Tên ngành", code: "Mã ngành", create: "new" },
  { id: "10-MARKET", api: "/api/Market", route: "/settings/categories/markets", label: "thị trường", name: "Tên thị trường", code: "Mã thị trường", create: "new" },
  { id: "11-TARGET", api: "/api/TargetCustomer", route: "/settings/categories/target-customers", label: "nhóm khách hàng mục tiêu", name: "Tên nhóm KHMT", code: "Mã nhóm KHMT", create: "new" },
  { id: "11-CERT", api: "/api/Certificate", route: "/settings/categories/certificates", label: "chứng chỉ", name: "Tên chứng chỉ", code: "Mã chứng chỉ", create: "create" },
];

for (const category of categories) {
  test(`[E2E-NGAN-${category.id}-VALIDATION] empty/whitespace fields never create ${category.label}`, async ({ page, audit }) => {
    await openPage(page, `${category.route}/${category.create}`, /^Thêm /);
    await page.getByRole("button", { name: "Lưu", exact: true }).click();
    await expect(page.getByText(/Vui lòng nhập/).filter({ visible: true }).first()).toBeVisible();
    await page.getByRole("textbox", { name: category.name, exact: false }).fill("   ");
    await page.getByRole("textbox", { name: category.code, exact: false }).fill("   ");
    await page.getByRole("button", { name: "Lưu", exact: true }).click();
    await expect(page.getByText(/Vui lòng nhập/).filter({ visible: true }).first()).toBeVisible();
    expect(audit.network.filter(item => item.method === "POST" && new URL(item.url).pathname === category.api)).toHaveLength(0);
    await page.getByRole("button", { name: "Hủy", exact: true }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Đồng ý", exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${category.route.replaceAll("/", "\\/")}(\\?.*)?$`));
  });

  test(`[E2E-NGAN-${category.id}] CRUD ${category.label}, payload, GET persistence, reload and deletion`, async ({ page, request, audit }) => {
    const code = e2eCode("CAT");
    const name = e2eName(`Danh mục ${category.label}`);
    const description = "Đào tạo và kết nối doanh nghiệp Việt Nam";
    audit.owned.push({ collection: category.api, code });
    await openPage(page, `${category.route}/${category.create}`, /^Thêm /);
    await page.getByRole("textbox", { name: category.name, exact: false }).fill(name);
    await page.getByRole("textbox", { name: category.code, exact: false }).fill(code);
    await page.getByRole("textbox", { name: "Mô tả", exact: true }).fill(description);
    const [created] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === category.api && response.request().method() === "POST"),
      page.getByRole("button", { name: "Lưu", exact: true }).click(),
    ]);
    expect(created.ok()).toBeTruthy();
    expect(created.request().postDataJSON()).toMatchObject({ code, name, description });
    await expect(page).not.toHaveURL(/\/(new|create)$/);
    await expect.poll(async () => {
      const response = await request.get(`${API}${category.api}/${code}`);
      return response.ok() ? await response.json() : null;
    }).toMatchObject({ code, name, description });
    await openPage(page, `${category.route}/${code}`);
    await expect(page.getByRole("textbox", { name: category.name, exact: false })).toHaveText(name);
    await expect(page.getByRole("textbox", { name: category.code, exact: false })).toHaveText(code);
    await page.getByRole("button", { name: "Chỉnh sửa", exact: true }).click();
    const updatedName = `${name} cập nhật`;
    await page.getByRole("textbox", { name: category.name, exact: false }).fill(updatedName);
    await page.getByRole("textbox", { name: "Mô tả", exact: true }).fill("");
    const [updated] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === `${category.api}/${code}` && response.request().method() === "PUT"),
      page.getByRole("button", { name: "Lưu", exact: true }).click(),
    ]);
    expect(updated.ok()).toBeTruthy();
    await expect(page).not.toHaveURL(/\/edit$/);
    await expect.poll(async () => {
      const stored = await (await request.get(`${API}${category.api}/${code}`)).json();
      return { ...stored, description: stored.description ?? "" };
    }).toMatchObject({ code, name: updatedName, description: "" });
    await openPage(page, `${category.route}/${code}`);
    await expect(page.getByRole("textbox", { name: category.name, exact: false })).toHaveText(updatedName);
    await openPage(page, category.route);
    await searchFor(page, updatedName);
    const deleteButton = page.getByRole("button", { name: `Xóa ${category.label} ${updatedName}`, exact: true });
    await expect(page.getByText(updatedName, { exact: true }).filter({ visible: true }).first()).toBeVisible();
    await deleteButton.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: /Hủy/ }).click();
    expect((await request.get(`${API}${category.api}/${code}`)).ok()).toBeTruthy();
    await deleteButton.click();
    const [deleted] = await Promise.all([
      page.waitForResponse(response => new URL(response.url()).pathname === `${category.api}/${code}` && response.request().method() === "DELETE"),
      page.getByRole("dialog").getByRole("button", { name: /Xác nhận|Đồng ý|Xóa/ }).click(),
    ]);
    expect(deleted.ok()).toBeTruthy();
    await expect.poll(async () => {
      const data = await (await request.get(`${API}${category.api}`)).json();
      return data.some((item: { code: string }) => item.code === code);
    }).toBe(false);
    await expect(page.getByText(updatedName, { exact: true })).toHaveCount(0);
    expect(audit.pageErrors).toEqual([]);
  });
}

test("[E2E-NGAN-10-FIELD-VALIDATION] empty field requires code, name and industry without POST", async ({ page, audit }) => {
  await openPage(page, "/settings/categories/fields/new", /Thêm lĩnh vực/);
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page.getByText(/Vui lòng/).filter({ visible: true }).first()).toBeVisible();
  expect(audit.network.filter(item => item.method === "POST")).toHaveLength(0);
});

test("[E2E-NGAN-10-FIELD] CRUD field and subgroups preserve the selected industry", async ({ page, request, audit }) => {
  const industryCode = e2eCode("IND");
  const industryName = e2eName("Ngành công nghệ");
  audit.owned.push({ collection: "/api/Industry", code: industryCode });
  const parentResponse = await request.post(`${API}/api/Industry`, { data: { code: industryCode, name: industryName, description: "" } });
  expect(parentResponse.ok()).toBeTruthy();
  expect(await (await request.get(`${API}/api/Industry/${industryCode}`)).json()).toMatchObject({ code: industryCode, name: industryName });
  const code = e2eCode("FLD");
  const name = e2eName("Lĩnh vực chuyển đổi số");
  audit.owned.push({ collection: "/api/Field", code });
  await openPage(page, "/settings/categories/fields/new", /Thêm lĩnh vực/);
  await page.getByRole("textbox", { name: "Tên lĩnh vực", exact: false }).fill(name);
  await page.getByRole("textbox", { name: "Mã lĩnh vực", exact: false }).fill(code);
  await selectOption(page, "Ngành", industryName);
  await page.getByPlaceholder("Nhập tên nhóm con").nth(0).fill("Giải pháp số");
  await page.getByPlaceholder("Nhập tên nhóm con").nth(1).fill("Hạ tầng số");
  const [created] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === "/api/Field" && response.request().method() === "POST"),
    page.getByRole("button", { name: "Lưu", exact: true }).click(),
  ]);
  expect(created.ok()).toBeTruthy();
  expect(created.request().postDataJSON()).toMatchObject({ code, name, industryCode });
  await expect(page).not.toHaveURL(/\/new$/);
  const stored = await (await request.get(`${API}/api/Field/${code}`)).json();
  expect(stored).toMatchObject({ code, name, industryCode });
  expect(stored.groups.map((group: { name: string }) => group.name).sort()).toEqual(["Giải pháp số", "Hạ tầng số"]);
  await openPage(page, `/settings/categories/fields/${code}`);
  await expect(page.getByRole("textbox", { name: "Tên lĩnh vực", exact: false })).toHaveText(name);
  await page.getByRole("button", { name: "Chỉnh sửa", exact: true }).click();
  await page.getByRole("textbox", { name: "Tên lĩnh vực", exact: false }).fill(`${name} cập nhật`);
  await page.getByRole("button", { name: "Lưu", exact: true }).click();
  await expect(page).not.toHaveURL(/\/edit$/);
  await expect.poll(async () => (await request.get(`${API}/api/Field/${code}`)).json()).toMatchObject({ code, name: `${name} cập nhật`, industryCode });
  await openPage(page, `/settings/categories/fields/${code}`);
  await expect(page.getByRole("textbox", { name: "Tên lĩnh vực", exact: false })).toHaveText(`${name} cập nhật`);
  await openPage(page, "/settings/categories/fields");
  await searchFor(page, name);
  await page.getByRole("button", { name: `Xóa lĩnh vực ${name} cập nhật`, exact: true }).click();
  const [deleted] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === `/api/Field/${code}` && response.request().method() === "DELETE"),
    page.getByRole("dialog").getByRole("button", { name: /Xác nhận|Đồng ý|Xóa/ }).click(),
  ]);
  expect(deleted.ok()).toBeTruthy();
  const remaining = await (await request.get(`${API}/api/Field`)).json();
  expect(remaining.some((field: { code: string }) => field.code === code)).toBe(false);
});
