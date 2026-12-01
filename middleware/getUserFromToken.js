import { getUserById } from "#db/queries/users";
import { verifyToken } from "#utils/jwt";

/** Attaches the logged-in user to the request when a valid token is sent. */
export default async function getUserFromToken(req, res, next) {
  const authorization = req.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return next();

  const token = authorization.split(" ")[1];
  try {
    const { id } = verifyToken(token);
    req.user = await getUserById(id);
    next();
  } catch {
    res.status(401).send("Invalid token.");
  }
}
