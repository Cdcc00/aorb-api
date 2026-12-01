import pg from "pg";

/** Shared Postgres connection used by every query file. */
const db = new pg.Client(process.env.DATABASE_URL);

export default db;
