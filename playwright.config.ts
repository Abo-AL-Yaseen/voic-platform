import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  timeout: 30_000,
  outputDir: ".tmp/playwright-results",
  reporter: "list",
  use: {
    baseURL: process.env.VOIC_E2E_FRONTEND_URL || "http://127.0.0.1:8443",
    channel: process.env.VOIC_CHROME_PATH ? undefined : "chrome",
    launchOptions: process.env.VOIC_CHROME_PATH ? { executablePath: process.env.VOIC_CHROME_PATH } : undefined,
    screenshot: "only-on-failure",
  },
  webServer:
    process.env.VOIC_E2E_EXTERNAL_SERVERS === "yes"
      ? undefined
      : {
          command: "pnpm dev --host 127.0.0.1",
          url: "http://127.0.0.1:8443",
          reuseExistingServer: true,
          timeout: 30_000,
        },
});
