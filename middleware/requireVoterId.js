const MAX_VOTER_ID_LENGTH = 100;

export default function requireVoterId(req, res, next) {
  if (req.user) return next();

  const voterId = req.get("X-Voter-Id");
  if (!voterId || voterId.length > MAX_VOTER_ID_LENGTH) {
    return res.status(400).send("Missing or invalid X-Voter-Id header.");
  }
  next();
}
