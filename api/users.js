import express from "express";
import { saveUsername } from "#db/queries/users";
import requireBody from "#middleware/requireBody";
import requireUser from "#middleware/requireUser";

const router = express.Router();
export default router;

const USERNAME_PATTERN = /^[A-Za-z0-9_.]{3,30}$/;
const UNIQUE_VIOLATION = "23505";

router.get("/me", requireUser, (req, res) => {
  res.send(req.user);
});

router.put("/me", requireUser, requireBody(["username"]), async (req, res) => {
  const { username } = req.body;
  if (typeof username !== "string" || !USERNAME_PATTERN.test(username)) {
    return res
      .status(400)
      .send("Username must be 3–30 characters: letters, numbers, dots or underscores.");
  }

  try {
    const user = await saveUsername({ id: req.user.id, username });
    res.send(user);
  } catch (error) {
    if (error.code === UNIQUE_VIOLATION) return res.status(409).send("That username is taken.");
    throw error;
  }
});
