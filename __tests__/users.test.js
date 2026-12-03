import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "#app";
import { logIn, signUp, withToken } from "./helpers.js";

describe("GET /users/me", () => {
  it("sends username null for someone who has not chosen one", async () => {
    const { id, token } = logIn();
    const response = await request(app).get("/users/me").set(withToken(token));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id, username: null });
  });

  it("sends the username once it is chosen", async () => {
    const { token, user } = await signUp("me_test");
    const response = await request(app).get("/users/me").set(withToken(token));

    expect(response.body).toEqual({ id: user.id, username: "me_test" });
  });

  it("sends 401 without a token", async () => {
    const response = await request(app).get("/users/me");
    expect(response.status).toBe(401);
  });

  it("sends 401 with an invalid token", async () => {
    const response = await request(app).get("/users/me").set(withToken("not-a-real-token"));
    expect(response.status).toBe(401);
  });
});

describe("PUT /users/me", () => {
  it("saves a username", async () => {
    const { id, token } = logIn();
    const response = await request(app)
      .put("/users/me")
      .set(withToken(token))
      .send({ username: "new_user" });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ id, username: "new_user" });
  });

  it("changes an existing username", async () => {
    const { token, user } = await signUp("old_name");
    const response = await request(app)
      .put("/users/me")
      .set(withToken(token))
      .send({ username: "new_name" });

    expect(response.body).toEqual({ id: user.id, username: "new_name" });
  });

  it("sends 409 when the username is taken", async () => {
    await signUp("taken_name");
    const { token } = logIn();
    const response = await request(app)
      .put("/users/me")
      .set(withToken(token))
      .send({ username: "taken_name" });
    expect(response.status).toBe(409);
  });

  it.each([["has space"], ["ab"], [123]])("sends 400 for username %j", async (username) => {
    const { token } = logIn();
    const response = await request(app).put("/users/me").set(withToken(token)).send({ username });
    expect(response.status).toBe(400);
  });

  it("sends 401 when logged out", async () => {
    const response = await request(app).put("/users/me").send({ username: "nobody" });
    expect(response.status).toBe(401);
  });
});
