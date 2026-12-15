import { clerkMiddleware } from "@resonant-projects/clerk-solidjs/start/server";
import { createAPIHandler } from "filesystem-routing/api";
import routes from "virtual:file-routes";

export default [
  clerkMiddleware({
    signInUrl: "/sign-in",
    signUpUrl: "/sign-up",
    ...(process.env.CLERK_EXAMPLE_STRICT_CSP === "true" && {
      contentSecurityPolicy: { strict: true },
    }),
  }),
  createAPIHandler(routes),
];
