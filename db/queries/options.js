import db from "#db/client";

export async function createOption({ postId, label, imageUrl, text }) {
  const sql = `
    INSERT INTO options (post_id, label, image_url, text)
    VALUES ($1, $2, $3, $4)
    RETURNING *;
  `;
  const {
    rows: [option],
  } = await db.query(sql, [postId, label, imageUrl, text]);
  return option;
}
