import pg from "pg";

const connectionString = process.env.DATABASE_URL;
const isLocal = /@?(localhost|127\.0\.0\.1)[:/]/.test(connectionString ?? "");

const db = new pg.Pool({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false },
  max: 5,
});

export default db;
