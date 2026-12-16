import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "#app";
import { imagePost, signUp, withToken } from "./helpers.js";

async function createEmptyPost() {
  const { token } = await signUp(`voter_owner_${Math.random().toString(36).slice(2, 8)}`);
  const { body: post } = await request(app).post("/posts").set(withToken(token)).send(imagePost);
  return post;
}

function vote(postId, voterId, choice) {
  return request(app).post(`/posts/${postId}/vote`).set("X-Voter-Id", voterId).send({ choice });
}

describe("POST /posts/:id/vote", () => {
  it("records a vote and shows the results to that voter", async () => {
    const post = await createEmptyPost();
    const response = await vote(post.id, "browser-1", "A");

    expect(response.status).toBe(200);
    expect(response.body.myVote).toBe("A");
    expect(response.body.results).toEqual({
      totalVotes: 1,
      A: { count: 1, percent: 100 },
      B: { count: 0, percent: 0 },
    });
  });

  it("switches the vote instead of adding a second one", async () => {
    const post = await createEmptyPost();
    await vote(post.id, "browser-2", "A");
    const response = await vote(post.id, "browser-2", "B");

    expect(response.body.myVote).toBe("B");
    expect(response.body.results.totalVotes).toBe(1);
    expect(response.body.results.B.count).toBe(1);
    expect(response.body.results.A.count).toBe(0);
  });

  it("keeps percents adding up to 100", async () => {
    const post = await createEmptyPost();
    await vote(post.id, "browser-3", "A");
    await vote(post.id, "browser-4", "A");
    const response = await vote(post.id, "browser-5", "B");

    expect(response.body.results.A.percent).toBe(67);
    expect(response.body.results.B.percent).toBe(33);
  });

  it("sends the counts to someone who has not voted, so the app can decide when to show them", async () => {
    const post = await createEmptyPost();
    await vote(post.id, "browser-6", "A");

    const response = await request(app).get(`/posts/${post.id}`).set("X-Voter-Id", "browser-7");
    expect(response.body.myVote).toBeNull();
    expect(response.body.results.totalVotes).toBe(1);
  });

  it("ties a logged-in user's vote to their account, not their browser", async () => {
    const post = await createEmptyPost();
    const { token } = await signUp("two_devices");

    await request(app)
      .post(`/posts/${post.id}/vote`)
      .set(withToken(token))
      .set("X-Voter-Id", "laptop")
      .send({ choice: "A" });

    const onPhone = await request(app)
      .get(`/posts/${post.id}`)
      .set(withToken(token))
      .set("X-Voter-Id", "phone");
    expect(onPhone.body.myVote).toBe("A");

    const switched = await request(app)
      .post(`/posts/${post.id}/vote`)
      .set(withToken(token))
      .set("X-Voter-Id", "phone")
      .send({ choice: "B" });
    expect(switched.body.myVote).toBe("B");
    expect(switched.body.results.totalVotes).toBe(1);
  });

  it("lets a logged-in user vote without the X-Voter-Id header", async () => {
    const post = await createEmptyPost();
    const { token } = await signUp("no_header_voter");

    const response = await request(app)
      .post(`/posts/${post.id}/vote`)
      .set(withToken(token))
      .send({ choice: "A" });
    expect(response.status).toBe(200);
    expect(response.body.myVote).toBe("A");
  });

  it("does not let a browser id pretend to be a user", async () => {
    const post = await createEmptyPost();
    const { token, user } = await signUp("real_user");
    await request(app)
      .post(`/posts/${post.id}/vote`)
      .set(withToken(token))
      .send({ choice: "A" });

    const response = await request(app)
      .get(`/posts/${post.id}`)
      .set("X-Voter-Id", `user-${user.id}`);
    expect(response.body.myVote).toBeNull();
  });

  it("sends 400 without the X-Voter-Id header", async () => {
    const response = await request(app).post("/posts/1/vote").send({ choice: "A" });
    expect(response.status).toBe(400);
  });

  it.each([["C"], ["a"], [""]])("sends 400 for choice %j", async (choice) => {
    const response = await vote(1, "browser-8", choice);
    expect(response.status).toBe(400);
  });

  it("sends 400 without a choice", async () => {
    const response = await request(app)
      .post("/posts/1/vote")
      .set("X-Voter-Id", "browser-9")
      .send({});
    expect(response.status).toBe(400);
  });

  it("sends 404 for a post that does not exist", async () => {
    const response = await vote(9999, "browser-10", "A");
    expect(response.status).toBe(404);
  });
});

function unvote(postId, voterId) {
  return request(app).delete(`/posts/${postId}/vote`).set("X-Voter-Id", voterId);
}

describe("DELETE /posts/:id/vote", () => {
  it("removes the vote and its count", async () => {
    const post = await createEmptyPost();
    await vote(post.id, "unvoter-1", "A");
    const response = await unvote(post.id, "unvoter-1");

    expect(response.status).toBe(200);
    expect(response.body.myVote).toBeNull();
    expect(response.body.results.totalVotes).toBe(0);
  });

  it("only removes that voter's vote", async () => {
    const post = await createEmptyPost();
    await vote(post.id, "unvoter-2", "A");
    await vote(post.id, "unvoter-3", "B");
    await unvote(post.id, "unvoter-2");

    const response = await request(app).get(`/posts/${post.id}`).set("X-Voter-Id", "unvoter-3");
    expect(response.body.results.totalVotes).toBe(1);
    expect(response.body.results.B.count).toBe(1);
  });

  it("removes a logged-in user's vote from any device", async () => {
    const post = await createEmptyPost();
    const { token } = await signUp("unvote_user");
    await request(app)
      .post(`/posts/${post.id}/vote`)
      .set(withToken(token))
      .set("X-Voter-Id", "laptop")
      .send({ choice: "B" });

    const response = await request(app)
      .delete(`/posts/${post.id}/vote`)
      .set(withToken(token))
      .set("X-Voter-Id", "phone");
    expect(response.body.myVote).toBeNull();
  });

  it("is fine when there was no vote to remove", async () => {
    const post = await createEmptyPost();
    const response = await unvote(post.id, "unvoter-4");

    expect(response.status).toBe(200);
    expect(response.body.myVote).toBeNull();
  });

  it("sends 400 without the X-Voter-Id header", async () => {
    const response = await request(app).delete("/posts/1/vote");
    expect(response.status).toBe(400);
  });

  it("sends 404 for a post that does not exist", async () => {
    const response = await unvote(9999, "unvoter-5");
    expect(response.status).toBe(404);
  });
});
