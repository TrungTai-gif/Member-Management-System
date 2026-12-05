import fs from "fs";
import { test, expect, API, cleanupOwned } from "./ngan.fixtures";
import { e2eCode, e2eName, e2eEmail, e2ePhone } from "../../fixtures/testData";

test.use({ trace: "off", video: "off", screenshot: "off", channel: "chrome" });
test.setTimeout(90_000);
test.afterEach(cleanupOwned);

test("[API-NGAN-CLUB] direct POST, list GET and detail GET preserve the same submitted fields", async ({ request, audit }, info) => {
  const fields = await (await request.get(`${API}/api/Field`)).json();
  const markets = await (await request.get(`${API}/api/Market`)).json();
  const code = e2eCode("APICLB");
  audit.owned.push({ collection: "/api/Club", code });
  const payload = { code, nameVi: e2eName("Câu lạc bộ đối chiếu API"), nameEn: "Vietnam Business Network",
    shortName: "VBN", address: "18 Nguyễn Du, Thành phố Hồ Chí Minh", taxCode: "0312345678", phone: e2ePhone(),
    email: e2eEmail("clubapi"), website: "https://example.com", fanpage: "https://example.com/club",
    foundedDate: "2020-03-15T00:00:00Z", decision: "Quyết định thành lập năm 2020",
    industry: fields[0].industryCode, field: fields[0].code, market: markets[0].code, isActive: true, members: [],
    contacts: [{ fullName: e2eName("Điều phối viên"), position: "Điều phối viên", phone: e2ePhone(), email: e2eEmail("contactapi"), gender: 0 }] };
  const post = await request.post(`${API}/api/Club`, { data: payload });
  const postBody = await post.json().catch(() => null);
  const detail = await request.get(`${API}/api/Club/bycode/${code}`);
  const detailBody = await detail.json();
  const list = await request.get(`${API}/api/Club`);
  const listRecord = (await list.json()).find((record: { code: string }) => record.code === code);
  fs.writeFileSync(info.outputPath("club-api-comparison.json"), JSON.stringify({
    request: { method: "POST", endpoint: "/api/Club", body: payload },
    post: { status: post.status(), body: postBody },
    list: { status: list.status(), record: listRecord },
    detail: { status: detail.status(), body: detailBody },
  }, null, 2));
  expect(post.ok()).toBeTruthy();
  expect(detail.ok()).toBeTruthy();
  const { foundedDate, ...expected } = payload;
  expect.soft(detailBody).toMatchObject(expected);
  expect.soft(detailBody.foundedDate?.slice(0, 10)).toBe(foundedDate.slice(0, 10));
  expect.soft(listRecord).toMatchObject(expected);
});

test("[API-NGAN-CERTIFICATE] PUT without code is rejected; PUT with code persists the edit", async ({ request, audit }, info) => {
  const code = e2eCode("APICERT");
  const name = e2eName("Chứng chỉ đối chiếu API");
  audit.owned.push({ collection: "/api/Certificate", code });
  const created = await request.post(`${API}/api/Certificate`, { data: { code, name, description: "Nội dung ban đầu" } });
  expect(created.ok()).toBeTruthy();
  expect(await (await request.get(`${API}/api/Certificate/${code}`)).json()).toMatchObject({ code, name });
  const invalid = await request.put(`${API}/api/Certificate/${code}`, { data: { name: `${name} thiếu mã`, description: "" } });
  const valid = await request.put(`${API}/api/Certificate/${code}`, { data: { code, name: `${name} cập nhật`, description: "Nội dung mới" } });
  const stored = await (await request.get(`${API}/api/Certificate/${code}`)).json();
  fs.writeFileSync(info.outputPath("certificate-api-comparison.json"), JSON.stringify({
    withoutCode: { status: invalid.status(), body: await invalid.json().catch(() => null) },
    withCode: { status: valid.status() }, get: stored,
  }, null, 2));
  expect(invalid.status()).toBe(400);
  expect(valid.ok()).toBeTruthy();
  expect(stored).toMatchObject({ code, name: `${name} cập nhật`, description: "Nội dung mới" });
});
