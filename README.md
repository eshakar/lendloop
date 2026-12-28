# LendLoop

A neighborhood tool-lending board: borrow what you need, lend what you don't.

Work in progress. In place so far: Clerk sign-in, the Convex data model with its
permissions and loan rules, the public landing page, the signed-in screens
(browse, listings, requests, incoming, loan details and admin), and loan
notifications and daily overdue reminders sent through n8n and a small NestJS
service. Failures show on the admin Automation page. The full README is still to
come.

- `next-lendloop/`: web app and Convex backend
- `nest-lendloop/`: notification service, plus the n8n workflows in `n8n/workflows/`

Each folder has a `.env.example` that explains its variables. The one in the repo
root is for Docker.

## Running the automation locally

1. Copy `.env.example` to `.env` and fill it in.
2. Set `N8N_WEBHOOK_URL`, `CONVEX_TO_N8N_SECRET` and `N8N_TO_CONVEX_SECRET` in
   Convex, as described in `next-lendloop/.env.example`.
3. Start n8n and the notification service: `docker compose up -d --wait`
4. Load the credentials and workflows into n8n:
   `node --env-file=.env nest-lendloop/n8n/setup.mjs`. n8n can take about 15
   seconds to switch to the new version.

With `DELIVERY_DRIVER=mock`, messages appear in `docker compose logs notifications`
instead of being emailed. The mock remembers which events it has sent in memory
only, so that list resets when the service restarts.

## When something fails

Admins see failed notifications, reminders and workflows on the Automation page.
If Convex itself cannot be reached, n8n cannot report there. The failed run is
still listed in n8n: open http://localhost:5678, sign in with the owner account
you created there, and look at Executions. Filter by the status Error.
