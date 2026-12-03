import { randomUUID } from "node:crypto";
import request from "supertest";
import app from "#app";

export const TEST_TOKEN_PREFIX = "test-token-";

export function logIn() {
  const id = randomUUID();
  return { id, token: `${TEST_TOKEN_PREFIX}${id}` };
}

export async function signUp(username) {
  const { token } = logIn();
  const response = await request(app).put("/users/me").set(withToken(token)).send({ username });
  return { token, user: response.body };
}

export function withToken(token) {
  return { Authorization: `Bearer ${token}` };
}

export const imagePost = {
  title: "Black or brown jacket?",
  description: "Both are the same price.",
  options: [
    { label: "A", imageUrl: "https://picsum.photos/seed/black/600/600" },
    { label: "B", imageUrl: "https://picsum.photos/seed/brown/600/600" },
  ],
};
