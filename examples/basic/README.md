# Basic example

A Solid 1 app on SolidStart that uses `@resonant-projects/clerk-solidjs` v4, with server
rendering, `clerkMiddleware()`, `auth()`, API routes and a webhook.

## Run it

1. From the repository root, install the dependencies:

   ```sh
   pnpm install
   ```

2. In `examples/basic`, copy `.env.example` to `.env.local` and fill in both keys from your
   Clerk development instance.

3. Start the app:

   ```sh
   pnpm run dev
   ```

To run the production build, use `pnpm run build` and then `pnpm run start`. `pnpm run start`
does not read `.env.local`, so set both keys in the environment.

## Where to look

- `src/middleware.ts`: `clerkMiddleware()` with a strict Content-Security-Policy
- `src/entry-server.tsx`: passes the policy's nonce to SolidStart
- `src/routes/protected/index.tsx`: `auth()` in a server query that redirects to sign-in
- `src/routes/api/me.ts`: `auth()` in an API route
- `src/routes/api/webhooks.ts`: verifies a Clerk webhook; needs `CLERK_WEBHOOK_SIGNING_SECRET`
