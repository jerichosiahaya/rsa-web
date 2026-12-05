import { defineConfig } from "vitest/config";
import path from "node:path";

/** Integration tests run against a real MySQL/MariaDB database (TEST_DATABASE_URL). */
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    include: ["tests/integration/**/*.test.ts"],
    globalSetup: ["tests/integration/global-setup.ts"],
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
