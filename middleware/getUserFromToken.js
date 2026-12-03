import { getUserById } from "#db/queries/users";
import { getAuthUserId } from "#utils/auth";

export default async function getUserFromToken(req, res, next) {
  const authorization = req.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return next();

  const id = await getAuthUserId(authorization.slice("Bearer ".length));
  if (!id) return res.status(401).send("Invalid token.");

  const profile = await getUserById(id);
  req.user = { id, username: profile?.username ?? null };
  next();
}
