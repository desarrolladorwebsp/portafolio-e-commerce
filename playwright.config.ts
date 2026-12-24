import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  use: {
    baseURL: "http://127.0.0.1:3191",
    channel: "chrome",
    launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  },
  webServer: {
    command: "npm run start -- -H 127.0.0.1 -p 3191",
    url: "http://127.0.0.1:3191",
    reuseExistingServer: false,
  },
  workers: 2,
  retries: 0,
  timeout: 25000,
  expect: { timeout: 5000 },
});
