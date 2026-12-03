import bcrypt from "bcryptjs";
import db from "#db/client";

export async function createUser({ username, password }) {
  const sql = `
    INSERT INTO users (username, password)
    VALUES ($1, $2)
    RETURNING id, username;
  `;
  const hashedPassword = await bcrypt.hash(password, 10);
  const {
    rows: [user],
  } = await db.query(sql, [username, hashedPassword]);
  return user;
}

export async function getUserById(id) {
  const sql = `
    SELECT id, username
    FROM users
    WHERE id = $1;
  `;
  const {
    rows: [user],
  } = await db.query(sql, [id]);
  return user;
}
