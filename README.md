# LendLoop

A neighborhood tool-lending board: borrow what you need, lend what you don't.

Work in progress. In place so far: Clerk sign-in, the Convex data model with its
permissions and loan rules, the public landing page, the signed-in screens
(browse, listings, requests, incoming, loan details and admin), and a small
NestJS service with environment checks and a health endpoint. Notifications,
reminders and the admin automation screen are not built yet.

- `next-lendloop/`: web app and Convex backend
- `nest-lendloop/`: notification service

Each folder has a `.env.example` that explains its variables.
