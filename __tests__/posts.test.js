import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "#app";
import { imagePost, logIn, signUp, withToken } from "./helpers.js";

describe("GET /posts", () => {
  it("sends every post, newest first, with results hidden from a new visitor", async () => {
    const response = await request(app).get("/posts");

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(12);

    const dates = response.body.map((post) => new Date(post.createdAt).getTime());
    expect(dates).toEqual([...dates].sort((a, b) => b - a));

    for (const post of response.body) {
      expect(post.results).toBeNull();
      expect(post.myVote).toBeNull();
      expect(post.options.map((option) => option.label)).toEqual(["A", "B"]);
      expect(post.options[0]).not.toHaveProperty("voteCount");
    }
  });
});

describe("GET /posts/:id", () => {
  it("sends one post", async () => {
    const response = await request(app).get("/posts/1");
    expect(response.status).toBe(200);
    expect(response.body.id).toBe(1);
    expect(response.body.author).toEqual({ id: expect.any(String), username: expect.any(String) });
  });

  it.each(["9999", "abc", "1.5", "99999999999"])("sends 404 for id %s", async (id) => {
    const response = await request(app).get(`/posts/${id}`);
    expect(response.status).toBe(404);
  });
});

describe("POST /posts", () => {
  it("sends 401 when logged out", async () => {
    const response = await request(app).post("/posts").send(imagePost);
    expect(response.status).toBe(401);
  });

  it("sends 403 until a username is chosen", async () => {
    const { token } = logIn();
    const response = await request(app).post("/posts").set(withToken(token)).send(imagePost);
    expect(response.status).toBe(403);
  });

  it("creates a post with one image option and one text option", async () => {
    const { token, user } = await signUp("poster");
    const response = await request(app)
      .post("/posts")
      .set(withToken(token))
      .send({
        title: "  New logo or keep the old one?  ",
        options: [
          { label: "B", text: "Keep the old one", caption: "  Free  " },
          { label: "A", imageUrl: "https://picsum.photos/seed/logo/600/600" },
        ],
      });

    expect(response.status).toBe(201);
    expect(response.body.title).toBe("New logo or keep the old one?");
    expect(response.body.description).toBeNull();
    expect(response.body.author).toEqual(user);
    expect(response.body.isOwner).toBe(true);
    expect(response.body.options).toEqual([
      expect.objectContaining({ label: "A", imageUrl: expect.any(String), text: null, caption: null }),
      expect.objectContaining({ label: "B", imageUrl: null, text: "Keep the old one", caption: "Free" }),
    ]);
    expect(response.body.results).toEqual({
      totalVotes: 0,
      A: { count: 0, percent: 0 },
      B: { count: 0, percent: 0 },
    });
  });

  it.each([
    ["the title is empty", { ...imagePost, title: "   " }],
    ["there is only one option", { ...imagePost, options: [imagePost.options[0]] }],
    [
      "both options are A",
      { ...imagePost, options: [imagePost.options[0], { ...imagePost.options[1], label: "A" }] },
    ],
    [
      "an option has no image or text",
      { ...imagePost, options: [imagePost.options[0], { label: "B", text: "  " }] },
    ],
    [
      "an option has both a photo and text",
      {
        ...imagePost,
        options: [imagePost.options[0], { ...imagePost.options[1], text: "Brown one" }],
      },
    ],
    [
      "option text is longer than 60 characters",
      { ...imagePost, options: [imagePost.options[0], { label: "B", text: "x".repeat(61) }] },
    ],
    [
      "a caption is longer than 40 characters",
      {
        ...imagePost,
        options: [imagePost.options[0], { ...imagePost.options[1], caption: "x".repeat(41) }],
      },
    ],
    [
      "an image URL is not a web address",
      { ...imagePost, options: [imagePost.options[0], { label: "B", imageUrl: "not a url" }] },
    ],
    ["options is not a list", { ...imagePost, options: "A and B" }],
  ])("sends 400 when %s", async (description, body) => {
    const { token } = await signUp(`invalid_${Math.random().toString(36).slice(2, 10)}`);
    const response = await request(app).post("/posts").set(withToken(token)).send(body);
    expect(response.status).toBe(400);
  });
});

describe("GET /posts/mine", () => {
  it("sends only the logged-in user's posts, with results visible", async () => {
    const { token, user } = await signUp("mine_test");
    await request(app).post("/posts").set(withToken(token)).send(imagePost);
    await request(app).post("/posts").set(withToken(token)).send(imagePost);

    const response = await request(app).get("/posts/mine").set(withToken(token));

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(2);
    for (const post of response.body) {
      expect(post.author).toEqual(user);
      expect(post.results).not.toBeNull();
    }
  });

  it("sends 401 when logged out", async () => {
    const response = await request(app).get("/posts/mine");
    expect(response.status).toBe(401);
  });
});

describe("DELETE /posts/:id", () => {
  it("lets only the owner delete a post", async () => {
    const owner = await signUp("delete_owner");
    const stranger = await signUp("delete_stranger");
    const { body: post } = await request(app)
      .post("/posts")
      .set(withToken(owner.token))
      .send(imagePost);

    const loggedOut = await request(app).delete(`/posts/${post.id}`);
    expect(loggedOut.status).toBe(401);

    const notOwner = await request(app).delete(`/posts/${post.id}`).set(withToken(stranger.token));
    expect(notOwner.status).toBe(403);

    const deleted = await request(app).delete(`/posts/${post.id}`).set(withToken(owner.token));
    expect(deleted.status).toBe(204);

    const gone = await request(app).get(`/posts/${post.id}`);
    expect(gone.status).toBe(404);
  });

  it("sends 404 for a post that does not exist", async () => {
    const { token } = await signUp("delete_missing");
    const response = await request(app).delete("/posts/9999").set(withToken(token));
    expect(response.status).toBe(404);
  });
});
