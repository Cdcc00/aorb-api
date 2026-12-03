import { execSync } from "node:child_process";
import { afterAll, beforeAll, vi } from "vitest";
import db from "#db/client";
import { TEST_TOKEN_PREFIX } from "./helpers.js";

vi.mock("#utils/auth", () => ({
  getAuthUserId: async (token) =>
    token.startsWith(TEST_TOKEN_PREFIX) ? token.slice(TEST_TOKEN_PREFIX.length) : null,
}));

beforeAll(async () => {
  execSync("npm run db:reset", { stdio: "ignore" });
  await db.connect();
});

afterAll(async () => {
  await db.end();
});
