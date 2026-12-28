import { clerkMiddleware } from "@clerk/nextjs/server";

// Makes the Clerk session available to the app. It does not protect routes:
// app/(app)/layout.tsx requires sign-in, and Convex functions protect the data.
export default clerkMiddleware({ signInUrl: "/sign-in" });

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
    "/__clerk/(.*)",
  ],
};
