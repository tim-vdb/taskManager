import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  fullyParallel: true,
  webServer: {
    command: "node src/server.js",
    url: "http://localhost:3000/health",
    reuseExistingServer: !process.env.CI,
    timeout: 15000,
    env: { PORT: "3000" },
  },
  use: {
    baseURL: "http://localhost:3000",
  },
});
