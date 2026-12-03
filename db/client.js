import pg from "pg";

const connectionString = process.env.DATABASE_URL;
const isLocal = /@?(localhost|127\.0\.0\.1)[:/]/.test(connectionString ?? "");

const db = new pg.Client({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false },
});

export default db;
