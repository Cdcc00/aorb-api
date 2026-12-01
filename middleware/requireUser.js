/** Sends 401 unless a user is logged in. Use on routes only posters can reach. */
export default function requireUser(req, res, next) {
  if (!req.user) return res.status(401).send("Please log in first.");
  next();
}
