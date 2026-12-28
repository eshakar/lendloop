# LendLoop

A neighborhood tool-lending board: borrow what you need, lend what you don't.

Work in progress. In place so far: Clerk sign-in, a local Convex backend with
the data model, permissions and loan rules, the theme, and a small NestJS
service with environment checks and a health endpoint. The screens for listing
and borrowing tools are not built yet.

- `next-lendloop/`: web app and Convex backend
- `nest-lendloop/`: notification service

Each folder has a `.env.example` that explains its variables.
