import db from "#db/client";

/** Finds one user by id, without the password. */
export async function getUserById(id) {
  const sql = `
    SELECT id, username, email
    FROM users
    WHERE id = $1;
  `;
  const {
    rows: [user],
  } = await db.query(sql, [id]);
  return user;
}
