import cors from "cors";
import express from "express";

import getUserFromToken from "#middleware/getUserFromToken";

const app = express();

// Only the Angular app (aorb-web) is allowed to call this API from a browser.
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use(getUserFromToken);

app.get("/", (req, res) => {
  res.send("AorB API is running.");
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send("Something went wrong, please try again.");
});

export default app;
