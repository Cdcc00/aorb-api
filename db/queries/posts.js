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

export async function createPostWithOptions({ userId, title, description, options }) {
  const sql = `
    WITH new_post AS (
      INSERT INTO posts (user_id, title, description)
      VALUES ($1, $2, $3)
      RETURNING id
    ), new_options AS (
      INSERT INTO options (post_id, label, image_url, text, caption)
      SELECT new_post.id, new_option.label, new_option.image_url, new_option.text, new_option.caption
      FROM new_post,
        json_to_recordset($4::json) AS new_option(label text, image_url text, text text, caption text)
    )
    SELECT id FROM new_post;
  `;
  const optionRows = options.map(({ label, imageUrl, text, caption }) => ({
    label,
    image_url: imageUrl,
    text,
    caption,
  }));
  const {
    rows: [post],
  } = await db.query(sql, [userId, title, description, JSON.stringify(optionRows)]);
  return post.id;
}

const selectPosts = `
  SELECT
    posts.id,
    posts.title,
    posts.description,
    posts.created_at AS "createdAt",
    json_build_object('id', users.id, 'username', users.username) AS author,
    (
      SELECT json_agg(
        json_build_object(
          'id', options.id,
          'label', options.label,
          'imageUrl', options.image_url,
          'text', options.text,
          'caption', options.caption,
          'voteCount', (SELECT count(*) FROM votes WHERE votes.option_id = options.id)
        )
        ORDER BY options.label
      )
      FROM options
      WHERE options.post_id = posts.id
    ) AS options,
    (
      SELECT options.label
      FROM votes
      JOIN options ON options.id = votes.option_id
      WHERE votes.post_id = posts.id AND votes.voter_id = $1
    ) AS "myVote",
    COALESCE(posts.user_id = $2, false) AS "isOwner"
  FROM posts
  JOIN users ON users.id = posts.user_id
`;

export async function getPosts({ voterId, userId }) {
  const sql = `${selectPosts} ORDER BY posts.created_at DESC;`;
  const { rows: posts } = await db.query(sql, [voterId, userId]);
  return posts.map(addResults);
}

export async function getPostsByUserId({ userId, voterId }) {
  const sql = `${selectPosts} WHERE posts.user_id = $2 ORDER BY posts.created_at DESC;`;
  const { rows: posts } = await db.query(sql, [voterId, userId]);
  return posts.map(addResults);
}

export async function getPostById({ id, voterId, userId }) {
  const sql = `${selectPosts} WHERE posts.id = $3;`;
  const {
    rows: [post],
  } = await db.query(sql, [voterId, userId, id]);
  return post ? addResults(post) : null;
}

export async function deletePost(id) {
  await db.query("DELETE FROM posts WHERE id = $1;", [id]);
}

function addResults(post) {
  const [optionA, optionB] = post.options;
  const countA = Number(optionA.voteCount);
  const countB = Number(optionB.voteCount);
  const totalVotes = countA + countB;
  const percentA = totalVotes === 0 ? 0 : Math.round((countA / totalVotes) * 100);
  const percentB = totalVotes === 0 ? 0 : 100 - percentA;

  const canSeeResults = post.myVote !== null || post.isOwner;

  return {
    ...post,
    options: post.options.map(({ voteCount, ...option }) => option),
    results: canSeeResults
      ? {
          totalVotes,
          A: { count: countA, percent: percentA },
          B: { count: countB, percent: percentB },
        }
      : null,
  };
}
