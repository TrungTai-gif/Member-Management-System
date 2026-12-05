import fs from "fs";
import { test as base, expect, type Page, type APIRequestContext, type TestInfo } from "@playwright/test";

export const API = "https://hca-api-staging-czeceyhtgaacauc6.eastasia-01.azurewebsites.net";
export const STAGING = process.env.E2E_BASE_URL || "https://member-management-staging.vercel.app";

type OwnedRecord = { collection: string; code: string; detail?: string };
type NetworkRecord = { method: string; url: string; status: number; body?: unknown; responseBody?: unknown };
export type NganAudit = {
  owned: OwnedRecord[];
  network: NetworkRecord[];
  pageErrors: string[];
  consoleErrors: string[];
};

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [
      key, /password|token|cookie|authorization/i.test(key) ? "[REDACTED]" : redact(item),
    ]));
  }
  return typeof value === "string"
    ? value.replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, "[REDACTED]")
    : value;
}

export const test = base.extend<{ audit: NganAudit }>({
  page: async ({ page }, use) => {
    page.setDefaultTimeout(15_000);
    page.setDefaultNavigationTimeout(45_000);
    await use(page);
  },
  request: async ({ request }, use) => {
    const protectedRequest = new Proxy(request, {
      get(target, key) {
        const member = Reflect.get(target, key);
        if (typeof member !== "function") return member;
        return async (...args: unknown[]) => {
          try { return await Reflect.apply(member, target, args); }
          catch (error) {
            throw new Error(String(redact(error instanceof Error ? error.message : error)));
          }
        };
      },
    });
    await use(protectedRequest);
  },
  viewport: async ({ isMobile }, use) => {
    await use(isMobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 });
  },
  audit: [async ({ page }, use, info) => {
    const audit: NganAudit = { owned: [], network: [], pageErrors: [], consoleErrors: [] };
    const responseTasks: Promise<void>[] = [];
    page.on("pageerror", error => audit.pageErrors.push(String(redact(error.message))));
    page.on("console", message => {
      if (message.type() === "error") audit.consoleErrors.push(String(redact(message.text())));
    });
    page.on("response", response => {
      if (!response.url().startsWith(`${API}/api/`) || response.url().includes("/api/Authenticate")) return;
      const request = response.request();
      let body: unknown;
      try { body = redact(request.postDataJSON()); } catch { body = undefined; }
      const record: NetworkRecord = {
        method: request.method(), url: response.url(), status: response.status(), body,
      };
      audit.network.push(record);
      if (request.method() !== "GET" || response.status() >= 400) {
        responseTasks.push(response.json().then(body => {
          record.responseBody = redact(body);
        }).catch(() => {}));
      }
    });
    await use(audit);
    await Promise.all(responseTasks);
    fs.mkdirSync(info.outputDir, { recursive: true });
    const result = { id: info.title, project: info.project.name, viewport: page.viewportSize(), url: page.url(),
      status: info.status, errors: info.errors.map(error => String(redact(error.message ?? ""))),
      network: audit.network, pageErrors: audit.pageErrors, consoleErrors: audit.consoleErrors };
    fs.writeFileSync(info.outputPath("sanitized-result.json"), JSON.stringify(result, null, 2));
    if (info.status !== info.expectedStatus && !page.isClosed()) {
      await page.screenshot({ path: info.outputPath("failure.png"), fullPage: true,
        mask: [page.locator('input[type="password"]')] }).catch(() => {});
    }
  }, { auto: true }],
});

export async function cleanupOwned(
  { request, audit }: { request: APIRequestContext; audit: NganAudit },
  info: TestInfo,
) {
  const cleanup: Array<OwnedRecord & { status: number; removed: boolean; error?: string }> = [];
  for (const owned of [...audit.owned].reverse()) {
    try {
      if (!owned.code.startsWith("E2E_DEVNGAN_")) throw new Error("Refusing to delete a non-owned record");
      const response = await request.delete(`${API}${owned.collection}/${encodeURIComponent(owned.code)}`);
      let removed = response.ok() || response.status() === 404;
      if (owned.detail) {
        const verification = await request.get(`${API}${owned.detail}/${encodeURIComponent(owned.code)}`);
        const data = await verification.json().catch(() => null);
        removed = removed && (verification.status() === 404 || (verification.ok()
          && (data === null || data === false || data.loginCode === "")));
      } else {
        const verification = await request.get(`${API}${owned.collection}`);
        const records = await verification.json().catch(() => null);
        removed = removed && verification.ok() && Array.isArray(records)
          && !records.some((record: { code: string }) => record.code === owned.code);
      }
      cleanup.push({ ...owned, status: response.status(), removed });
    } catch (error) {
      cleanup.push({ ...owned, status: 0, removed: false,
        error: String(redact(error instanceof Error ? error.message : error)) });
    }
  }
  fs.mkdirSync(info.outputDir, { recursive: true });
  fs.writeFileSync(info.outputPath("cleanup.json"), JSON.stringify(cleanup, null, 2));
  expect(cleanup.filter(item => !item.removed), "Every owned record must be removed in afterEach").toEqual([]);
}

export { expect };

export async function openPage(page: Page, route: string, title?: RegExp) {
  const catalogs = route === "/clubs/new"
    ? Promise.all(["/api/Industry", "/api/Field", "/api/Market"].map(endpoint =>
      page.waitForResponse(response => new URL(response.url()).pathname === endpoint
        && response.request().method() === "GET" && response.status() === 200)))
    : Promise.resolve();
  const response = await page.goto(`${STAGING}${route}`, { waitUntil: "domcontentloaded" });
  expect(response?.ok()).toBeTruthy();
  await expect(page).not.toHaveURL(/\/login$/);
  if (title) await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await catalogs;
}

export async function selectOption(page: Page, trigger: string | RegExp, option?: string) {
  await page.getByRole("button", { name: trigger }).click();
  const choices = page.getByRole("option");
  await expect(choices.first()).toBeVisible();
  const choice = option ? page.getByRole("option", { name: option, exact: true }) : choices.first();
  const label = (await choice.innerText()).trim();
  await choice.click();
  return label;
}

export async function searchFor(page: Page, text: string) {
  await page.getByRole("textbox").first().fill(text);
  await expect.poll(() => new URL(page.url()).searchParams.get("search") ?? "").toBe(text.trim());
}

export async function openRowMenu(page: Page) {
  const trigger = page.getByRole("button", { name: "Mở menu hành động", exact: true });
  await expect(trigger).toHaveCount(1);
  await trigger.scrollIntoViewIfNeeded();
  await expect(trigger).toBeInViewport({ ratio: 1 });
  await trigger.click();
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
}

