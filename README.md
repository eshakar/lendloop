# LendLoop

A neighborhood tool-lending board: borrow what you need, lend what you don't.

Work in progress. In place so far: Clerk sign-in, the Convex data model with its
permissions and loan rules, the signed-in screens (browse, listings, requests,
incoming and admin), and a small NestJS service with environment checks and a
health endpoint. The public landing page, notifications and reminders are not
built yet.

- `next-lendloop/`: web app and Convex backend
- `nest-lendloop/`: notification service

Each folder has a `.env.example` that explains its variables.
