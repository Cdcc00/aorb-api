import { defineConfig } from "vitest/config";

process.loadEnvFile();

export default defineConfig({
  test: {
    fileParallelism: false,
    setupFiles: ["./__tests__/setup.js"],
  },
});
