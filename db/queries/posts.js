import db from "#db/client";

export async function createPost({ userId, title, description, createdAt }) {
  const sql = `
    INSERT INTO posts (user_id, title, description, created_at)
    VALUES ($1, $2, $3, COALESCE($4, now()))
    RETURNING *;
  `;
  const {
    rows: [post],
  } = await db.query(sql, [userId, title, description, createdAt]);
  return post;
}
