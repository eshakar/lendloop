# LendLoop

A neighborhood tool-lending board: borrow what you need, lend what you don't.
Neighbors list tools, request them for a range of dates, and get notifications
and overdue reminders through n8n.

**Live demo:** https://lendloop-tau-seven.vercel.app

The demo runs the web app on Vercel and the backend on Convex. n8n and NestJS are
not hosted, so the demo sends no notifications or reminders: they show as retrying,
then failed, on the Automation page. The full setup runs locally, as described below.
Sign-in uses a Clerk development instance.

## Screenshots

**Landing page.** Anyone can see which tools are available.

![Landing page with the live list of available tools](next-lendloop/docs/landing.jpg)

| Browse tools | Pick dates and send a request |
|---|---|
| ![Browse page](next-lendloop/docs/browse.jpg) | ![Request form with a calendar where booked days are greyed out](next-lendloop/docs/request.jpg) |

| The borrower follows their requests | The lender answers requests and marks returns |
|---|---|
| ![My requests page with a cancelled and an approved request](next-lendloop/docs/my-requests.jpg) | ![Loan details with a Mark as returned button](next-lendloop/docs/lender.jpg) |

| An overdue loan, with its reminder | Admins see failed and retrying notifications |
|---|---|
| ![Overdue loan with a sent reminder in the timeline](next-lendloop/docs/loan.jpg) | ![Automation page with notifications that are being retried](next-lendloop/docs/automation.jpg) |

**On a phone**

<img src="next-lendloop/docs/phone.jpg" alt="Landing page at phone width" width="260">

## Project folders

- `next-lendloop/`: Next.js web app and Convex backend
- `nest-lendloop/`: NestJS notification service, plus the n8n workflows in `n8n/workflows/`

## Local setup

You need Node.js 24, Docker, and a free [Clerk](https://clerk.com) account.
Convex runs on your computer and needs no account.

**1. Install**

```sh
npm ci --prefix next-lendloop
npm ci --prefix nest-lendloop
```

**2. Clerk.** Create an application in the Clerk dashboard. Then:

- Turn on the [Convex integration](https://dashboard.clerk.com/apps/setup/convex)
  and note the Frontend API URL.
- Under Configure, Sessions, Customize session token, add
  `"name": "{{user.first_name}}"` and save. Without it, everyone is shown as
  "Neighbor".
- Copy `next-lendloop/.env.example` to `next-lendloop/.env.local` and fill in the
  two Clerk keys from the API keys page.

**3. Secrets.** Copy `.env.example` to `.env` in the repo root and fill it in.
Make each secret with:

```sh
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**4. Convex.** In `next-lendloop/`, start Convex and leave it running. When asked,
choose to run it locally without an account.

```sh
npx convex dev
```

The first run stops at missing variables. In a second terminal, also in
`next-lendloop/`, set them. For the two secrets, leave out the value and paste it
when asked, so it stays out of your shell history.

```sh
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
npx convex env set APP_TIMEZONE Asia/Kolkata
npx convex env set ALLOW_SEED true
npx convex env set N8N_WEBHOOK_URL http://127.0.0.1:5678/webhook/loan-events
npx convex env set CONVEX_TO_N8N_SECRET
npx convex env set N8N_TO_CONVEX_SECRET
```

**5. n8n and the notification service.** From the repo root:

```sh
docker compose up -d --wait
node --env-file=.env nest-lendloop/n8n/setup.mjs
```

The second command creates the three n8n credentials from `.env`, then imports and
publishes the three workflows. To do it by hand instead, open
http://localhost:5678, create three Crypto credentials with the names used in the
workflow files, put each secret in the Hmac Secret field, and import the files.

**6. The app.** In `next-lendloop/`, run `npm run dev` and open
http://localhost:3000.

**7. An admin and sample data.** Sign in once with two different accounts. Their
user IDs are in the Clerk dashboard under Users. In `next-lendloop/`:

```sh
npx convex run users:makeAdmin "{clerkUserId:'user_...'}"
npx convex run seed:run "{lenderClerkUserId:'user_...',borrowerClerkUserId:'user_...'}"
```

The seed adds ten tools and one overdue loan. Reminders go out at 9:00 every day.
To send them now, open "LendLoop 2: Overdue reminders" in n8n and run it. n8n does
not start the error workflow for runs you start by hand.

With the default `mock` driver, messages are not emailed. See them with
`docker compose logs notifications`.

**How the parts reach each other.** A Convex deployment in the cloud cannot reach
n8n on your laptop, so Convex runs locally too. Convex calls n8n on
`127.0.0.1:5678`. n8n runs in a container, where `localhost` means the container
itself, so it calls the Convex HTTP endpoints at `host.docker.internal:3211`.

### Checks

Run these in each project folder. The build is `npm run build`.

```sh
npm run lint
npm run typecheck
npm test
```

## Hosting n8n

`docker-compose.server.yml` adds what a public server needs. Caddy gets an HTTPS
certificate and forwards one address only, `POST /webhook/loan-events`. The n8n
editor and NestJS stay private.

You need a Linux server with 2 GB of memory and Docker, SSH access to it, and a name
that points to it. Everything runs from your own computer:

1. Copy `.env.example` to `.env.production.local`. Use new secrets, fill in the server
   part at the end, and set the same two signing secrets in the Convex production
   deployment.
2. Connect Docker to the server, start the containers, and load the workflows:

   ```sh
   docker context create lendloop --docker host=ssh://root@SERVER_ADDRESS
   docker --context lendloop compose --env-file .env.production.local up -d --build --wait
   node --env-file=.env.production.local nest-lendloop/n8n/setup.mjs
   ```

3. In Convex, set `N8N_WEBHOOK_URL` to `https://YOUR_NAME/webhook/loan-events`.
4. To open the editor, run `ssh -L 5679:127.0.0.1:5678 root@SERVER_ADDRESS` and go to
   http://localhost:5679.

## Environment variables

| Name | Where it is set | Purpose |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `next-lendloop/.env.local` | Clerk sign-in in the browser. Not a secret |
| `CLERK_SECRET_KEY` | `next-lendloop/.env.local` and `.env` | Server access to Clerk: sessions in Next.js, email lookup in NestJS |
| `CONVEX_DEPLOYMENT` | `next-lendloop/.env.local`, written by Convex | Which deployment the Convex CLI uses |
| `NEXT_PUBLIC_CONVEX_URL` | `next-lendloop/.env.local`, written by Convex | Where the browser reaches Convex |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | `next-lendloop/.env.local`, written by Convex | Address of the Convex HTTP endpoints. The app does not read it |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex | Verifies sign-in tokens |
| `APP_TIMEZONE` | Convex and `.env` | Decides what "today" is for loans, and when 9:00 is for n8n |
| `N8N_WEBHOOK_URL` | Convex | Where loan events are sent |
| `CONVEX_TO_N8N_SECRET` | Convex and `.env` | Signs requests from Convex to n8n |
| `N8N_TO_CONVEX_SECRET` | Convex and `.env` | Signs requests from n8n to Convex |
| `N8N_TO_NEST_SECRET` | `.env` | Signs requests from n8n to NestJS |
| `N8N_ENCRYPTION_KEY` | `.env` | Encrypts the credentials stored in n8n |
| `N8N_DOMAIN` | `.env.production.local`, server only | Public name of the n8n server, for its HTTPS certificate |
| `CONVEX_SITE_URL` | `.env.production.local`, server only | Where n8n reaches the Convex production deployment |
| `DOCKER_CONTEXT`, `COMPOSE_FILE`, `COMPOSE_PATH_SEPARATOR`, `COMPOSE_ENV_FILES` | `.env.production.local`, server only | Point the Docker commands at the server and its settings |
| `ALLOW_SEED` | Convex, development only | The seed function refuses to run without it |
| `DELIVERY_DRIVER` | `.env` | `mock` (default) writes a log line, `email` sends through Resend |
| `RESEND_API_KEY`, `EMAIL_FROM` | `.env` | Only needed for the `email` driver |
| `PORT` | Fixed in `docker-compose.yml` | Port NestJS listens on |

Next.js, Convex and NestJS check their variables when they start or deploy, and
name what is missing without printing values.

## Architecture

```mermaid
flowchart LR
  Browser[Next.js app] <-->|queries and mutations| Convex
  Clerk -->|sign-in| Browser
  Convex -->|signed loan event| N8N[n8n]
  N8N -->|signed notification| Nest[NestJS]
  Nest -->|look up email| Clerk
  Nest -->|email driver| Resend
  N8N <-->|signed: overdue loans, results, failures| Convex
```

- **Convex** owns all data, permissions, loan rules, and the history of what was sent.
- **Next.js** talks only to Convex. It never calls n8n or NestJS.
- **n8n** decides when to send and what to do when sending fails.
- **NestJS** only delivers. It has no database and knows no loan rules.

**Why NestJS?** It is an addition to the requested stack. n8n saves the data of
every run, so an email looked up in n8n would be stored there. NestJS looks it up
at the last moment, so addresses never reach n8n. For fewer moving parts, this
step could move into n8n, at the cost of that separation.

**When a loan changes**

1. The Convex mutation changes the loan and saves an event in the `outboxEvents`
   table, in one transaction.
2. An internal action sends the signed event to n8n.
3. n8n checks the signature, then asks NestJS to deliver.
4. NestJS checks its own signature, looks up the email, and sends the message once.
5. n8n answers 200 only after NestJS confirms. Convex then marks the event as
   delivered. Any other answer means a retry.

![n8n workflow that checks a loan event's signature and asks NestJS to deliver it](nest-lendloop/docs/workflow-request-notification.png)

**When a loan is overdue**

1. Every day at 9:00, n8n asks Convex for overdue loans without a reminder today.
2. It handles one loan at a time, so one failure does not stop the others.
3. It saves each result in Convex, where it shows in the loan's timeline.

![n8n workflow that sends overdue reminders one loan at a time](nest-lendloop/docs/workflow-overdue-reminders.png)

**When a workflow fails**

n8n starts the error workflow, which sends a short summary to Convex. It shows on
the Automation page.

![n8n workflow that reports a failed run to Convex](nest-lendloop/docs/workflow-error-handler.png)

n8n is pinned to 3.7.6, the stable release when this was built, so an update cannot
change the workflows unnoticed.

## Roles and permissions

| Action | Signed out | User | Tool owner or lender | Borrower | Admin |
|---|---|---|---|---|---|
| See names and categories of available tools | Yes | Yes | Yes | Yes | Yes |
| Browse full listings | No | Yes | Yes | Yes | Yes |
| List a tool | No | Yes | Yes | Yes | Yes |
| Edit a listing | No | No | Own | No | No |
| Remove a listing | No | No | Own, unless booked or on loan | No | Any |
| Request a tool | No | Yes | Not their own | Yes | Yes |
| Approve, decline or mark as returned | No | No | Own tools | No | No |
| Cancel a pending request | No | No | No | Own | No |
| Open a loan's details and timeline | No | No | Own | Own | No |
| See all loans and the Automation page | No | No | No | No | Yes |
| Set trusted lenders | No | No | No | No | Yes |
| Make someone an admin | No | No | No | No | No, only from the Convex CLI or dashboard |

Admins are also users, so they have the same rights over their own tools and loans.

## Security decisions

- **Permissions live in Convex functions.** The app hides buttons for convenience only.
- **Identity comes from the verified token.** No function accepts the caller's
  identity or a role as an argument, and a test checks every public function.
- **No public function can change a role.** New people always get `user`.
- **Missing and forbidden look the same.** Opening someone else's loan says "Loan
  not found", so nobody learns which IDs exist.
- **Inputs are checked on the server**, including text lengths, dates and the
  allowed status changes.
- **Service calls are signed** with HMAC-SHA256 over the timestamp, method, path
  and raw body, with a different secret for each direction. Signatures are checked
  before the body is parsed, and rejected after 5 minutes with an empty or generic 401.
- **Signature comparison does not leak timing.** Convex and NestJS compare in
  constant time. n8n has no such comparison, so the workflow hashes both
  signatures again with the secret and compares the results.
- **A replayed request does nothing new**, because every event and reminder has a
  fixed ID.
- **Secrets stay in ignored files, Convex variables and encrypted n8n
  credentials.** They are not in code, workflow files or logs.
- **Small attack surface.** NestJS has no port on the host, runs without root and
  with a read-only file system, and limits body size and request rate. n8n is
  reachable only from the same computer.
- **Emails are plain text**, and line breaks are removed from tool names, so a
  listing cannot inject markup or headers.

## Data minimization

| Who | Receives | Why, and what is left out |
|---|---|---|
| Signed-out visitors | Tool name and category | Enough to see what is available. No IDs, owners or descriptions |
| Other users | First name, trusted badge, booked dates | Enough to plan a loan. No email, Clerk ID, or who booked it |
| Convex | First name and Clerk user ID | Never stores an email address |
| n8n | Event ID and type, loan ID, recipient's Clerk ID, tool name, dates | Runs are deleted after 7 days. No names or emails |
| NestJS | Recipient's Clerk ID, tool name, dates | Looks up the email when sending and does not store it. Logs show `s***@example.com` |
| Resend (`email` driver) | Email address and message | Needed to deliver |

## Reliability

- **Outbox.** The event is saved together with the loan change, so a change never
  happens without its notification being recorded.
- **Retries.** Convex tries up to 5 times and waits 30 seconds, then 1, 2 and 4
  minutes. The next try is scheduled before each send, so a crash does not lose the
  event. n8n also retries each HTTP call three times.
- **Idempotency.** Each event and each daily reminder has one key, `loanId:type` or
  `loanId:date`. Convex keeps one record per key, `sent` never goes back to
  `failed`, and the delivery driver sends each key once.
- **Failures are visible.** The Automation page shows failed and retrying
  notifications, failed reminders and failed workflow runs. An error workflow
  reports a short summary without stack traces, addresses or user IDs.
- **If Convex is unreachable**, n8n cannot report to the app, but the failed run
  stays in its own list. Open http://localhost:5678, sign in with the owner account
  you created there, and filter Executions by Error.

### Known limits

- If a message is sent but the confirmation is lost, the retry relies on the
  driver to recognize the key. The mock driver remembers keys in memory, so **that
  list resets when NestJS restarts**. Resend remembers them for 24 hours. A repeat
  outside those limits would be sent twice.
- After 5 failed tries, an event stays `failed`. There is no button to send it again.
- A failed reminder is tried again the next day, with a new key.
- A loan returned while reminders are being sent can still get one last reminder.
- A page left open past midnight may show "overdue" late, until its data changes.
- Lists show at most 200 rows and have no paging.
- Nothing limits how many requests one person can send, and each one notifies the lender.
- The `email` driver is tested against a fake Resend, not the real service.

## For production

- **Secrets:** a managed secret store, with rotation that accepts the old and new
  secret for a short time.
- **n8n:** queue mode with Postgres instead of one container with SQLite, and single
  sign-on for the editor.
- **Clerk:** a production instance, which needs its own domain.
- **Monitoring:** alerts for failed events and runs, not only a page to look at.
- **Audit log:** who removed a listing is stored, but role and trust changes are not.
- **Data retention:** delete old events, reminders and failures on a schedule, and
  handle deleted Clerk accounts.
- **Abuse:** a limit on requests per person, and a strict Content Security Policy.
- **CI:** run lint, type checks, tests, builds and a secret scan on every change.

## How AI tools were used

- Claude Code (Anthropic) wrote most of the code, tests and this README, working
  from a written specification.
- The work was split into phases. The plan was approved before any code was
  written, and each phase was approved before the next one started.
- Claude Code read current documentation for Next.js, Clerk, Convex, n8n and NestJS
  instead of relying on memory, ran the checks after each phase, and tried the app
  in a browser.
- The screen designs were made in Google Stitch.

## Credits

The landing page headline is adapted from [React Bits](https://github.com/DavidHDev/react-bits),
which keeps its own license.
