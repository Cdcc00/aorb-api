import cors from "cors";
import express from "express";

import postsRouter from "#api/posts";
import uploadsRouter from "#api/uploads";
import usersRouter from "#api/users";
import getUserFromToken from "#middleware/getUserFromToken";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL?.split(",") }));
app.use(express.json());
app.use(getUserFromToken);

app.get("/", (req, res) => {
  res.send("AorB API is running.");
});

app.use("/users", usersRouter);
app.use("/posts", postsRouter);
app.use("/uploads", uploadsRouter);

app.use((req, res) => {
  res.status(404).send("Not found.");
});

app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).send("Request body must be valid JSON.");
  }
  console.error(err);
  res.status(500).send("Something went wrong, please try again.");
});

export default app;
