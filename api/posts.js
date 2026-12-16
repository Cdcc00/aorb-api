import express from "express";
import {
  createPostWithOptions,
  deletePost,
  getPostById,
  getPosts,
  getPostsByUserId,
} from "#db/queries/posts";
import { deleteVote, saveVote } from "#db/queries/votes";
import requireBody from "#middleware/requireBody";
import requireUser from "#middleware/requireUser";
import requireUsername from "#middleware/requireUsername";
import requireVoterId from "#middleware/requireVoterId";
import parseNewPost from "#utils/parseNewPost";

const router = express.Router();
export default router;

const MAX_POST_ID = 2147483647;

router.get("/", async (req, res) => {
  const posts = await getPosts(getViewer(req));
  res.send(posts);
});

router.get("/mine", requireUser, async (req, res) => {
  const posts = await getPostsByUserId(getViewer(req));
  res.send(posts);
});

router.post(
  "/",
  requireUser,
  requireUsername,
  requireBody(["title", "options"]),
  async (req, res) => {
    const { error, post } = parseNewPost(req.body);
    if (error) return res.status(400).send(error);

    const postId = await createPostWithOptions({ userId: req.user.id, ...post });
    const createdPost = await getPostById({ id: postId, ...getViewer(req) });
    res.status(201).send(createdPost);
  },
);

router.get("/:id", loadPost, (req, res) => {
  res.send(req.post);
});

router.delete("/:id", requireUser, loadPost, async (req, res) => {
  if (!req.post.isOwner) return res.status(403).send("You can only delete your own posts.");

  await deletePost(req.post.id);
  res.sendStatus(204);
});

router.post(
  "/:id/vote",
  requireVoterId,
  requireBody(["choice"]),
  loadPost,
  async (req, res) => {
    const option = req.post.options.find((option) => option.label === req.body.choice);
    if (!option) return res.status(400).send('Choice must be "A" or "B".');

    await saveVote({ postId: req.post.id, optionId: option.id, voterId: getViewer(req).voterId });
    const updatedPost = await getPostById({ id: req.post.id, ...getViewer(req) });
    res.send(updatedPost);
  },
);

router.delete("/:id/vote", requireVoterId, loadPost, async (req, res) => {
  await deleteVote({ postId: req.post.id, voterId: getViewer(req).voterId });
  const updatedPost = await getPostById({ id: req.post.id, ...getViewer(req) });
  res.send(updatedPost);
});

function getViewer(req) {
  const browserId = req.get("X-Voter-Id");
  let voterId = null;
  if (req.user) voterId = `user-${req.user.id}`;
  else if (browserId) voterId = `browser-${browserId}`;

  return { voterId, userId: req.user?.id ?? null };
}

async function loadPost(req, res, next) {
  const { id } = req.params;
  if (!/^\d+$/.test(id) || Number(id) > MAX_POST_ID) {
    return res.status(404).send("Post not found.");
  }

  const post = await getPostById({ id: Number(id), ...getViewer(req) });
  if (!post) return res.status(404).send("Post not found.");

  req.post = post;
  next();
}
