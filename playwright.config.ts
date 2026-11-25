import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  use: {
    ...devices["Desktop Chrome"],
    baseURL: process.env.CW_TEST_ORIGIN,
    trace: "retain-on-failure",
    channel: process.env.CW_TEST_BROWSER_CHANNEL || undefined,
  },
});
