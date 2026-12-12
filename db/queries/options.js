import db from "#db/client";

export async function createOption({ postId, label, imageUrl, text, caption }) {
  const sql = `
    INSERT INTO options (post_id, label, image_url, text, caption)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *;
  `;
  const {
    rows: [option],
  } = await db.query(sql, [postId, label, imageUrl, text, caption ?? null]);
  return option;
}
