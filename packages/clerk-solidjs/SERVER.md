# Server integration

### Middleware

`clerkMiddleware()` authenticates each request. Set `start.middleware` in
`@solidjs/vite-plugin` to the middleware module and enable SSR and server
functions as needed.

```ts
// vite.config.ts
import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [
    solid({
      start: { middleware: './src/middleware.ts' },
      ssr: true,
      serverFunctions: true
    })
  ]
});
```

```ts
// src/middleware.ts
import { clerkMiddleware } from '@resonant-projects/clerk-solidjs/start/server';

export default clerkMiddleware();
```

Place Clerk first if other middleware or API handlers read `auth()`.

It reads `CLERK_SECRET_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` (or
`CLERK_PUBLISHABLE_KEY`) and the other `CLERK_*` variables on each request.
Pass options to override them. Every `authenticateRequest()` option is accepted,
such as `authorizedParties`, `organizationSyncOptions`, `satelliteAutoSync` and
`jwtKey`. When options depend on the request, for example per-tenant keys or
runtime bindings, pass a function. It receives the request's `url` and the
Solid request event:

```ts
export default [
  clerkMiddleware(async ({ url }) => ({
    secretKey: await secretKeyForTenant(url.hostname)
  }))
];
```

The middleware puts Clerk's response headers on every response, including
session-refresh cookies and `x-clerk-auth-*` diagnostics, and hands the request's
auth state to the browser through Solid’s hydration registry.

#### Frontend API proxy

Where a network blocks Clerk's Frontend API, serve it from your app:

```ts
clerkMiddleware({ frontendApiProxy: { enabled: true } });
```

Requests under `/__clerk` (set another with `path`) go to Clerk without being
authenticated, and the browser uses the proxy: unless you pass a `proxyUrl`, the
proxy's URL becomes it. `enabled` can be a function of the request URL, such as
`(url) => url.hostname.endsWith('.example.com')`.

#### Content Security Policy

`contentSecurityPolicy` sets a `Content-Security-Policy` header that allows Clerk,
the instance's Frontend API, Stripe and Cloudflare Turnstile. Your `directives`
are merged with Clerk's, and `['none']` replaces a directive. `reportOnly` and
`reportTo` report violations instead of, or as well as, blocking them.

With `strict: true`, Clerk generates a nonce per request and sets
`event.nonce` before rendering. The generated Vite entries apply it to Solid's
scripts, including the hydration payload. Middleware can read the nonce at
`event.locals.clerkNonce`. Use it for scripts or styles your application adds.

```ts
export default clerkMiddleware({ contentSecurityPolicy: { strict: true } });
```

`'strict-dynamic'` lets those scripts load clerk-js and Clerk's UI. Clerk's CSP
replaces a route's policy. A `Reporting-Endpoints` header keeps the route's
other groups.

#### Debugging

`debug: true` logs, for each request, the options, the URL, the request state
and the auth object, between `[clerk debug start]` and `[clerk debug end]` lines.
It leaves credentials out. Keys and tokens are cut to their first characters and
cookies to their names. URLs keep their parameter names but no values. Headers keep
their values only when they carry no credentials, such as `host`, `accept` or
`x-clerk-auth-status`; others are listed by name. Options and the auth object's
debug data keep booleans, numbers and Clerk's own settings, such as `domain`;
other text values are cut. The policy Clerk generates is logged as sent, since every
browser receives it.

#### Server-only code

`@resonant-projects/clerk-solidjs/start/server` is server-only. In a browser
build it resolves to a stand-in with the same exports. A route file can import
`auth` for its `"use server"` functions without bundling `@clerk/backend` into
the browser. Calling `auth()`, `clerkClient()` or the others in the browser
throws an error that says where to call them.

On Netlify, handshake redirects on a development instance carry a cache-busting
parameter, so Netlify does not serve one from its cache in a loop.

### The `auth()` helper

With the middleware in place, `auth()` returns the request's auth object on the
server: in `"use server"` functions and queries, API routes, and middleware
that runs after `clerkMiddleware()`. `event.locals.auth` holds the same session
object. To type it, add this line to a `.d.ts` file in your app, such as
`src/global.d.ts`:

```ts
/// <reference types="@resonant-projects/clerk-solidjs/start/env" />
```

Leave it out if your app already declares `auth` on `RequestEventLocals` in `@solidjs/web`.

```ts
import { createMemo } from 'solid-js';
import {
  auth,
  clerkClient
} from '@resonant-projects/clerk-solidjs/start/server';

async function getProfile() {
  'use server';
  const { userId, redirectToSignIn } = auth();
  // A 307 to sign-in that comes back to this page afterwards.
  if (!userId) throw redirectToSignIn();
  const { firstName } = await clerkClient().users.getUser(userId);
  return { firstName };
}

export default function Profile() {
  const user = createMemo(() => getProfile());
  // ...
}
```

A session with pending tasks counts as signed out unless you pass
`auth({ treatPendingAsSignedOut: false })`. API routes can also accept machine
tokens: API keys, M2M tokens and OAuth access tokens. Set
`CLERK_MACHINE_SECRET_KEY` for M2M tokens.

```ts
// src/routes/api/data.ts
import { auth } from '@resonant-projects/clerk-solidjs/start/server';

export function GET() {
  const { isAuthenticated, tokenType } = auth({
    acceptsToken: ['session_token', 'api_key']
  });
  if (!isAuthenticated) return new Response(null, { status: 401 });
  // ...
}
```

`clerkClient()` is a Backend API client configured from the same env.
`verifyToken`, `createClerkClient`, `reverificationError` and
`reverificationErrorResponse` are exported from `/start/server` too.

### Webhooks

```ts
// src/routes/api/webhooks.ts
import type { APIHandler } from 'filesystem-routing/api';
import { verifyWebhook } from '@resonant-projects/clerk-solidjs/webhooks';

export const POST: APIHandler = async ({ request }) => {
  try {
    const event = await verifyWebhook(request); // uses CLERK_WEBHOOK_SIGNING_SECRET
    // event.type, event.data
    return new Response(null, { status: 204 });
  } catch {
    return new Response('Invalid webhook signature', { status: 400 });
  }
};
```

### Routing

`@resonant-projects/clerk-solidjs/start` exports `SignIn`, `SignUp`,
`UserProfile`, `OrganizationProfile` and `OrganizationList` with path routing
taken from the current route. Put them on a catch-all route, such as
`src/routes/sign-in/[...rest].tsx`, and they need no `path` prop. The start-mode
`ClerkProvider` also makes Clerk's navigation wait until the router has finished
each navigation.
