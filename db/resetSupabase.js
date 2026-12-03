import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import pg from "pg";

const connectionString = process.env.SUPABASE_DATABASE_URL;
if (!connectionString) {
  console.error("Add SUPABASE_DATABASE_URL to .env first.");
  process.exit(1);
}

const db = new pg.Client({ connectionString, ssl: { rejectUnauthorized: false } });

try {
  await db.connect();
  await db.query(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  await db.end();
} catch (error) {
  console.error(`Could not set up the Supabase database: ${error.code ?? ""} ${error.message}`);
  process.exit(1);
}

execFileSync("node", ["db/seed.js"], {
  stdio: "inherit",
  env: { ...process.env, DATABASE_URL: connectionString },
});
