import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "#app";
import { isStorageConfigured } from "#utils/storage";
import { signUp, withToken } from "./helpers.js";

describe("POST /uploads", () => {
  it("sends 401 when logged out", async () => {
    const response = await request(app).post("/uploads");
    expect(response.status).toBe(401);
  });

  it.skipIf(isStorageConfigured())("sends 503 until Supabase is set up", async () => {
    const { token } = await signUp("upload_no_storage");
    const response = await request(app).post("/uploads").set(withToken(token));
    expect(response.status).toBe(503);
  });

  it.runIf(isStorageConfigured())("sends 400 for a file that is not a JPG or PNG", async () => {
    const { token } = await signUp("upload_wrong_type");
    const response = await request(app)
      .post("/uploads")
      .set(withToken(token))
      .attach("image", Buffer.from("not really an image"), {
        filename: "fake.png",
        contentType: "image/png",
      });
    expect(response.status).toBe(400);
  });
});
