export default function requireUsername(req, res, next) {
  if (!req.user.username) return res.status(403).send("Choose a username first.");
  next();
}
