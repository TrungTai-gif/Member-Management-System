import { expect, type Page, type Response } from "@playwright/test";

export const STAGING_API_FALLBACK =
  "https://hca-api-staging-czeceyhtgaacauc6.eastasia-01.azurewebsites.net";

export const extractApiOrigin = (response: Response): string => {
  try {
    return new URL(response.url()).origin;
  } catch {
    return STAGING_API_FALLBACK;
  }
};

export const expectNoHorizontalOverflow = async (page: Page): Promise<void> => {
  const overflow = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth + 1);
};

export const trackPageErrors = (page: Page): string[] => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  return errors;
};

export const apiDeleteSafe = async (
  page: Page,
  apiOrigin: string,
  path: string,
): Promise<void> => {
  try {
    await page.request.delete(`${apiOrigin}${path}`);
  } catch {
    // Bỏ qua nếu bản ghi đã bị xóa trong luồng test.
  }
};

export const formatLocalDate = (date: Date): string => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

export const formatDateTimeLocal = (
  date: Date,
  hour: number,
  minute: number,
): string => {
  const hh = String(hour).padStart(2, "0");
  const mm = String(minute).padStart(2, "0");
  return `${formatLocalDate(date)}T${hh}:${mm}`;
};

export const futureDate = (daysAhead: number): Date => {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d;
};
