# AorB API

Express + PostgreSQL API for **AorB**, an app where anyone can vote on everyday "A or B" decisions.
The frontend lives in [aorb-web](../aorb-web).

## Getting started

1. Create a Postgres database: `createdb aorb`
2. Copy `.env.example` to `.env` and fill in the values.
3. Install and seed: `npm install && npm run db:reset`
4. Start the server: `npm run dev`
