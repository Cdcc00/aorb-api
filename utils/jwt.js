import jwt from "jsonwebtoken";

const SECRET = process.env.JWT_SECRET;

/** Creates a login token that expires in 7 days. */
export function createToken(payload) {
  return jwt.sign(payload, SECRET, { expiresIn: "7d" });
}

/** Reads the payload from a token, or throws if the token is invalid. */
export function verifyToken(token) {
  return jwt.verify(token, SECRET);
}
