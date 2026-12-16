import db from "#db/client";

export async function saveVote({ postId, optionId, voterId }) {
  const sql = `
    INSERT INTO votes (post_id, option_id, voter_id)
    VALUES ($1, $2, $3)
    ON CONFLICT (post_id, voter_id)
    DO UPDATE SET option_id = EXCLUDED.option_id, created_at = now()
    RETURNING *;
  `;
  const {
    rows: [vote],
  } = await db.query(sql, [postId, optionId, voterId]);
  return vote;
}

export async function deleteVote({ postId, voterId }) {
  const sql = `
    DELETE FROM votes
    WHERE post_id = $1 AND voter_id = $2;
  `;
  await db.query(sql, [postId, voterId]);
}
