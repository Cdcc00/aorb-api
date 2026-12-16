# AorB API

Express + PostgreSQL API for **AorB**, an app where anyone can vote on everyday "A or B" decisions.
The frontend lives in [aorb-web](https://github.com/Cdcc00/aorb-web).

> **A note on this repo:** I'm a product designer, and this capstone is about learning how to work
> with engineers on the frontend: building UI from Figma, reusable components, layout and styles.
> The backend isn't my focus, so most of this API was written by Claude
> while I reviewed the database design and tested the endpoints. My own work is concentrated in
> [aorb-web](https://github.com/Cdcc00/aorb-web).

## Logging in

Accounts are handled by [Supabase Auth](https://supabase.com/docs/guides/auth), so people can sign up
with email and password or with Google. The Angular app signs people in with `@supabase/supabase-js`
directly; this API never sees a password. It only checks the Supabase access token sent with each request.

1. The frontend signs in with Supabase (`signUp`, `signInWithPassword` or `signInWithOAuth({ provider: "google" })`)
   and gets a session with an `access_token`.
2. Every request to this API sends `Authorization: Bearer <access_token>`.
3. `GET /users/me` answers `{ id, username }`. `username` is `null` for someone new, so show a
   "choose a username" step and send `PUT /users/me`. Creating a post needs a username.

The `user.id` is the Supabase Auth user id (a UUID).

## How a request says who it's from

| Header | Send it | What it is |
| --- | --- | --- |
| `X-Voter-Id: <id>` | On every request | A random id the browser creates once and keeps in localStorage. It lets people vote without an account. |
| `Authorization: Bearer <token>` | When logged in | The Supabase session's `access_token`. |

**Who a vote belongs to.** When logged in, a vote belongs to the account, so it is the same vote on
every device and `X-Voter-Id` is ignored. When logged out, a vote belongs to the browser's `X-Voter-Id`.
A vote cast while logged out is not moved to the account after logging in.

Base URL in development: `http://localhost:3000`.

## Endpoints

🔒 = needs `Authorization`. Errors are sent as plain text you can show to the user.

| Method | Path | Body | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/users/me` 🔒 | | 200 `user` (`username` may be `null`) | 401 |
| PUT | `/users/me` 🔒 | `{ username }` | 200 `user` | 400 invalid, 401, 409 username taken |
| GET | `/posts` | | 200 `[post]`, newest first | |
| GET | `/posts/mine` 🔒 | | 200 `[post]` | 401 |
| GET | `/posts/:id` | | 200 `post` | 404 |
| POST | `/posts` 🔒 | `{ title, description?, options }` | 201 `post` | 400, 401, 403 no username yet |
| DELETE | `/posts/:id` 🔒 | | 204 | 401, 403 not yours, 404 |
| POST | `/posts/:id/vote` | `{ choice: "A" \| "B" }` | 200 `post` | 400, 404 |
| POST | `/uploads` 🔒 | form-data field `image` | 201 `{ url }` | 400, 401, 503 storage not set up |

A `user` is `{ id, username }`, where `id` is the Supabase Auth user id.

## A post

```json
{
  "id": 1,
  "title": "Black or brown jacket?",
  "description": "Both are the same price.",
  "createdAt": "2026-12-02T18:30:00.000Z",
  "author": { "id": "2f1c8e4a-…", "username": "maya_k" },
  "options": [
    { "id": 1, "label": "A", "imageUrl": "https://…", "text": null, "caption": "Tan trench" },
    { "id": 2, "label": "B", "imageUrl": null, "text": "Keep my current one", "caption": null }
  ],
  "myVote": "A",
  "isOwner": false,
  "results": {
    "totalVotes": 26,
    "A": { "count": 16, "percent": 62 },
    "B": { "count": 10, "percent": 38 }
  }
}
```

| Field | Meaning in the UI |
| --- | --- |
| `options[].imageUrl` / `text` | Each option is either a photo (`imageUrl`) or a text card (`text`), never both. Options A and B can be different types. |
| `options[].caption` | Optional short line shown under the photo or the text card, or `null`. |
| `myVote` | `"A"`, `"B"` or `null`: which option this account (or, when logged out, this browser) picked. |
| `isOwner` | `true` when the logged-in user wrote the post (show the delete button). |
| `results` | Always sent. The app shows it only after this voter has voted (or to the owner), so the card stays in its "before voting" state. Percents add up to 100. |

## Common flows

**Vote or change a vote.** Send the same `X-Voter-Id` (or the token, when logged in) each time.
Voting again switches the vote.

```http
POST /posts/1/vote
X-Voter-Id: 3f2c9a7e-…
Content-Type: application/json

{ "choice": "A" }
```

The response is the updated post, with `myVote` and `results` filled in.

**Create a post with images.** Upload each image first, then send the returned URLs.

1. `POST /uploads` with form-data field `image` → `{ "url": "https://…" }`
2. `POST /posts`:

```json
{
  "title": "New logo or keep the old one?",
  "description": "For my portfolio site.",
  "options": [
    { "label": "A", "imageUrl": "https://…", "caption": "New logo" },
    { "label": "B", "text": "Keep the old one" }
  ]
}
```

**Log in.** Sign in with Supabase in the frontend, then call `GET /users/me` with the session's
`access_token`. If `username` is `null`, ask for one and send `PUT /users/me`. Supabase keeps the
session and refreshes the token; always send the current one. If a request answers 401
"Invalid token.", sign the person out.

## Rules the API checks

| Rule | Error |
| --- | --- |
| Username: 3–30 letters, numbers, dots or underscores | 400 |
| Username already used | 409 |
| Creating a post before choosing a username | 403 |
| Title required, up to 200 characters; description up to 1000 | 400 |
| Exactly one option A and one option B, each with either an `imageUrl` (http/https) or `text` (up to 60 characters), not both | 400 |
| Option `caption`: optional, up to 40 characters | 400 |
| Images: JPG or PNG, up to 5 MB | 400 |
| Deleting someone else's post | 403 |
| Voting while logged out without `X-Voter-Id`, or a choice other than `"A"` / `"B"` | 400 |

## Trying it out

[`requests.http`](requests.http) has a ready-made request for every endpoint. Open it in VS Code with
the REST Client extension. "Log in with Supabase" uses a test account: create one in the Supabase
dashboard (Authentication → Users → Add user) and put its email and password, plus the project's
publishable key, in `.env` (see `.env.example`). Send that request first, then the rest in order.
`npm test` runs the automated tests (it resets the local database and does not call Supabase Auth).

Seeded posts belong to made-up users who can't log in, so a real account starts with no posts.

`npm run db:reset:supabase` creates the same tables in the Supabase database and fills them with seed
data. It needs `SUPABASE_DATABASE_URL` (the Session pooler connection string) in `.env`, and it
**deletes everything already in those tables**.

## Deploying

The API runs on Render as a Node web service (build `npm ci`, start `npm start`) and uses the
Supabase database. Set these environment variables on Render:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Supabase Session pooler connection string |
| `SUPABASE_URL` | `https://<project-id>.supabase.co` |
| `SUPABASE_SECRET_KEY` | Supabase secret key |
| `CLIENT_URL` | Frontend address(es), comma-separated, e.g. `http://localhost:4200,https://aorb.example.com` |

## Database

```dbml
table users {
  id uuid [pk, note: "Supabase Auth user id"]
  username text [unique, not null]
}

table posts {
  id serial [pk]
  user_id uuid [not null, ref: > users.id]
  title text [not null]
  description text
  created_at timestamptz [not null, default: `now()`]
}

table options {
  id serial [pk]
  post_id int [not null, ref: > posts.id]
  label text [not null, note: "'A' or 'B'"]
  image_url text [note: "photo option; exactly one of image_url / text is set"]
  text text [note: "text-card option"]
  caption text [note: "optional line under the photo or text card"]

  indexes {
    (post_id, label) [unique]
  }
}

table votes {
  id serial [pk]
  post_id int [not null, ref: > posts.id]
  option_id int [not null, ref: > options.id]
  voter_id text [not null]
  created_at timestamptz [not null, default: `now()`]

  indexes {
    (post_id, voter_id) [unique]
  }
}
```

`users` holds only the public profile; emails and passwords live in Supabase Auth. A row is created
the first time someone chooses a username. Row Level Security is turned on for every table with no policies, so Supabase's public Data API
can't read or change them; only this API (connecting as the database owner) can. Every foreign key uses `ON DELETE CASCADE`, so deleting a user or post also removes its options and votes.
Uploaded images live in a public Supabase Storage bucket named `post-images`; the database stores only their URLs.
