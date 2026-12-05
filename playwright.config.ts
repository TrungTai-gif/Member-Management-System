import fs from "fs";
import path from "path";
import { defineConfig, devices } from "@playwright/test";

// Nạp biến môi trường từ .env.e2e (nếu có) mà không cần cài thêm package dotenv
const envE2ePath = path.resolve(process.cwd(), ".env.e2e");
if (fs.existsSync(envE2ePath)) {
  const lines = fs.readFileSync(envE2ePath, "utf-8").split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    const val = line.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (key && process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

const AUTH_FILE = "playwright/.auth/admin.json";

export default defineConfig({
  testDir: "./src/__tests__/E2E",
  timeout: 45_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : 2,
  reporter: [["html", { open: "never" }], ["list"]],
  use: {
    baseURL:
      process.env.E2E_BASE_URL || "https://member-management-staging.vercel.app",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "setup",
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: "desktop-chrome",
      use: {
        ...devices["Desktop Chrome"],
        storageState: AUTH_FILE,
      },
      dependencies: ["setup"],
    },
    {
      name: "mobile-chrome",
      use: {
        ...devices["Pixel 7"],
        storageState: AUTH_FILE,
      },
      dependencies: ["setup"],
    },
  ],
});
