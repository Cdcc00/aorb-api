import db from "#db/client";

export async function getUserById(id) {
  const sql = `
    SELECT id, username
    FROM users
    WHERE id = $1;
  `;
  const {
    rows: [user],
  } = await db.query(sql, [id]);
  return user ?? null;
}

export async function saveUsername({ id, username }) {
  const sql = `
    INSERT INTO users (id, username)
    VALUES ($1, $2)
    ON CONFLICT (id) DO UPDATE SET username = EXCLUDED.username
    RETURNING id, username;
  `;
  const {
    rows: [user],
  } = await db.query(sql, [id, username]);
  return user;
}
