# clerk-solidjs

## 5.1.2

### Patch Changes

- ca2f4f3: Calling `reload()` on a sign-in's `firstFactorVerification` or `secondFactorVerification` before Clerk has loaded now throws `reload() called before Clerk is loaded`. The message named `__internal_toSnapshot` instead.

## 5.1.1

### Patch Changes

- 2254720: Update `@clerk/backend` to 3.41.0 (plus the test dependency `@clerk/testing` 2.3.22). Clerk's other packages are already at their latest releases.

  **Passed through from Clerk.**

  - `clerkClient().organizations` adds `searchOrganizations()`, which filters organizations by metadata, member, name, slug or creation date and pages with a cursor. `getOrganizationList()` is unchanged.
  - `Organization` adds `missingMemberWithElevatedPermissions`, which is set when you search with `includeMissingMemberWithElevatedPermissions: true`.

## 5.1.0

### Minor Changes

- 0dc509c: Update Clerk dependencies to the Dec 17 releases: `@clerk/backend` 3.40.0 and `@clerk/shared` 4.55.0 (plus dev/test dependencies `@clerk/clerk-js` 6.50.6, `@clerk/ui` 1.48.0, `@clerk/localizations` 4.30.0 and `@clerk/testing` 2.3.21).

  **`useReverification()` accepts `prefill`, from `@clerk/shared` 4.54.0.** It is called with the call's arguments when reverification is needed. When the user resets a breached or compromised password to reverify, Clerk's modal saves `prefill`'s `passwordReset.newPassword` instead of asking for the new password again. Custom `onNeedsReverification` handlers receive the value as `prefill`. If `prefill` throws, the call rejects with that error and no modal opens. `UseReverificationOptions` and `UseReverificationResultOptions` take an optional type parameter for the call's arguments, so existing uses keep compiling.

  **Passed through from Clerk.**
  - `@clerk/backend` 3.40.0: `clerkClient.enterpriseConnections` adds `createEnterpriseConnectionTestRun()` and `getEnterpriseConnectionTestRunList()`.
  - `@clerk/shared` 4.55.0: after a failed verification check, sign-in and sign-up show a reference users can send to support, styled with the new `protectCheckReferenceBox`, `protectCheckReferenceLabel` and `protectCheckReference` appearance elements. Claude is a supported OAuth provider strategy.
  - `@clerk/shared` 4.54.0: custom-scheme deep links passed to a custom `routerPush` or `routerReplace` keep every `null` in the URL.

## 5.0.0

### Major Changes

- 7310c3c: Support Solid 2 in the full SDK. Client integrations keep their existing Clerk hooks and components. Server integrations move from SolidStart to start mode in the Solid Vite plugin. See MIGRATION.md for the middleware, router, and hydration changes.

## 5.0.0-next.0

### Major Changes

- Support Solid 2 in the full SDK. Client integrations keep their existing Clerk hooks and components. Server integrations move from SolidStart to start mode in the Solid Vite plugin. See MIGRATION.md for the middleware, router, and hydration changes.

## 4.10.0

### Minor Changes

- SolidStart apps can now list APIs in `/.well-known/poppy.json`. Pass `poppy: { apis: [...] }` to `clerkMiddleware()` with a `type`, `url` and `description` for each API. For duplicate URLs, the last entry wins. Use `poppy: true` to serve Clerk's document unchanged.

  With `@clerk/backend` 3.39.0, `verifyToken()` and `clerkMiddleware()` accept multiple public keys during signing key rotation. Pass an array to `jwtKey` or a comma-separated list to `CLERK_JWT_KEY`. Upgrade every service that reads the setting before adding a second key. Earlier versions can fail verification with a list.

  Clerk also accepts `organizationId` for experimental OAuth token exchange and rejects malformed `aud` claims when you configure an audience. This release updates `@clerk/shared` to 4.53.3 and refreshes the examples and development tools. The Solid and SolidStart peer ranges stay the same.

## 4.9.1

### Patch Changes

- Update `@solid-primitives/jsx-tokenizer` to 1.1.6, `@tanstack/query-core` to 5.108.6, and `csstype` to 3.2.4. Refresh the SolidStart and Vite examples and the build, test, and release tools with releases published at least three days before the dependency audit. The supported Solid and SolidStart peer ranges are unchanged.

## 4.9.0

### Minor Changes

- 49ba7ef: Update Clerk dependencies to the Dec 3–6 releases: `@clerk/backend` 3.36.2 and `@clerk/shared` 4.53.0 (plus dev/test dependencies `@clerk/clerk-js` 6.50.1, `@clerk/ui` 1.47.2, `@clerk/localizations` 4.29.2, and `@clerk/testing` 2.3.15).

  **Upstream change in `@clerk/backend` 3.36.0 (ES256 removal).** `@clerk/backend` 3.36.0 removed the ES256 token verification support introduced in 3.34.0. `verifyToken()` and `clerkMiddleware()` now reject ES256-signed tokens with `token-invalid-algorithm` (only `RS256`, `RS384`, and `RS512` are supported). `jwtKey` no longer accepts P-256 public keys, and a configured `jwtKey` is now always used without falling back to JWKS.

  **Passed through from Clerk.**
  - `@clerk/backend` 3.36.1 / 3.36.2: `verifyToken()` now rejects OAuth 2.0 JWT access tokens with a descriptive `token-invalid` error directing callers to `authenticateRequest()`, and the `headerType` option is deprecated.
  - `@clerk/shared` 4.52.0 / 4.53.0: `OrganizationResource` exposes experimental organization access-policy methods; `ClerkAPIError.meta` adds `lockoutExpiresInSeconds`; `localization.unstable__errors` adds `verification_failed`.
  - `clerk-js` 6.49.0–6.50.1 and `@clerk/ui` 1.47.x: UI and localization fixes for lockout messaging, duplicate OTP submissions, and the email verification link page. Apps loading Clerk from the CDN receive these automatically; apps that pin script versions or bundle `@clerk/ui` must update those separately.

## 4.8.0

### Minor Changes

- eccfad2: Update `@clerk/backend` to 3.34.0. `verifyToken()` and SolidStart authentication now support ES256-signed tokens and Clerk instances with multiple signing keys.

  When `CLERK_JWT_KEY` uses a different algorithm from the token, verification can fetch the matching key from Clerk if a secret key is configured. Session cookies signed by a key that has left Clerk's key set now trigger a handshake when possible. If the request cannot start a handshake, Clerk signs it out with `session-token-kid-mismatch`.

### Patch Changes

- eef2eb1: `setActive()` now rejects with an `Error` when no Clerk instance is available, such as during server rendering. The message says that `setActive()` cannot run without one and leaves out your session and organization parameters. Before, the promise rejected with `undefined`. If your code catches that rejection and checks for `undefined`, check for an `Error` instead. When a Clerk instance exists, `setActive()` still forwards your parameters and passes on Clerk's own result or rejection unchanged.

## 4.7.0

### Minor Changes

- 59eb0e4: Update Clerk dependencies to the Nov 24 releases: `@clerk/backend` 3.33.0 and `@clerk/shared` 4.49.0.

  **`<HandleSSOCallback />` continues only an SSO sign-up on the sign-up page.** As in `@clerk/react` 6.19.5, it calls `navigateToSignUp()` for a sign-up that went through SSO and still needs another step, such as a legal acceptance, a username or an unverified email address, or that failed at the provider. The provider's error is on `signUp.verifications.externalAccount.error` from `useSignUp()`. Before, any `missing_requirements` sign-up was sent there. That included a callback with no sign-up at all, because the sign-up reports `missing_requirements` when none exists, and an unfinished password or email sign-up left on the client from an earlier attempt. A callback marked `?intent=signIn` no longer resumes a sign-up that is already on the client. A sign-in with an external account no user has is still transferred to a sign-up, and goes to `navigateToSignUp()` if that sign-up needs another step. A callback that matches no step now stays on the callback page, as upstream's does. Examples are a sign-in that needs client trust, or one that needs a first factor with only enterprise SSO factors.

  **Passed through from Clerk.** `clerkClient()` gains `users.searchUsers()`, a cursor-paged user search that can filter on metadata, external accounts and banned or deprovisioned users, and `users.getUserListWithoutCount()`, which returns `{ data }` without counting users. `sessions.revokeSession()` and `users.updateUser()` accept `resetDeviceTrust`, which makes Clerk forget the affected devices. `updateUser()` accepts it only with a new password and `signOutOfOtherSessions: true`. `auth().debug()` trims `machineSecretKey` to a short prefix, as it does `secretKey`. `ClerkAPIResponseError` errors carry `meta.remainingAttempts`, the password confirmation attempts left in the current session. `0` means the session has ended.

  clerk-js 6.47.0 and `@clerk/ui` 1.45.0 show how many attempts remain after a wrong current password, when a user changes their password or reverifies. Once the attempts run out, Clerk ends the session in every tab. The next prebuilt sign-in form explains why the session ended. The messages are customizable with the new `unstable__errors.password_confirmation_*` localization keys. By default apps load clerk-js and `@clerk/ui` from the CDN by major version, so they get these from Clerk. Apps that pin a script version, bundle `@clerk/ui` or pass their own `Clerk` must update those themselves.

- 5a5b358: Update Clerk dependencies to the Nov 25 releases: `@clerk/backend` 3.33.1 and `@clerk/shared` 4.50.0.

  **Passed through from Clerk.** `useSignUp()`'s `signUp.create()` accepts a `channel`. With `strategy: 'phone_code'` and a `phoneNumber`, it creates the sign-up and sends the code over that channel, such as `'whatsapp'`, in one request. `signUp.update()` accepts a `password`, so a custom flow can set one on a sign-up created without it, such as one started from an invitation. Both reach clerk-js unchanged, also when called before Clerk loads. `useOAuthConsent()`'s consent info has an optional `maxOrganizations`, the most organizations one consent can grant. Clerk sets it to `1` unless the instance allows more. It can be `undefined`, so handle that before enforcing a limit.

  A session token whose header or payload is JSON but not an object is now an invalid token. `clerkMiddleware()` signs out a request that sends one as a Bearer token, with reason `token-invalid`. A request that sends one in the session cookie gets a signed-out state or a handshake redirect. Now `verifyToken()` rejects it with a `TokenVerificationError` whose reason is `token-invalid`. Before, `verifyToken()` threw a `TypeError` for a `null` header.

  clerk-js 6.48 and `@clerk/ui` 1.46.0 let `<OAuthConsent />` grant access to several organizations at once, up to the instance's limit. They also stop refreshing tokens in the background for a session that was removed or signed out. `authenticateWithPopup()` refuses an identity provider URL that is not `http:` or `https:`. `user.update({ unsafeMetadata })` replaces the metadata in one request, and keeps a key set to `null` as `null`. To remove a key, leave it out. By default apps load clerk-js and `@clerk/ui` from the CDN by major version, so they get these from Clerk. Apps that pin a script version, bundle `@clerk/ui` or pass their own `Clerk` must update those themselves.

## 4.6.1

### Patch Changes

- e09653c: **`handleRedirectCallback()` and `handleGoogleOneTapCallback()` now return clerk-js's result.** As in `@clerk/react` 6.19.4, both wait for clerk-js to load, resolve with what clerk-js returns once it has finished, and pass an optional `customNavigate` through to clerk-js. Before, they resolved right away with nothing, and dropped `customNavigate`.

  **Awaiting callers now see rejections.** When clerk-js fails to handle the callback, the promise rejects with its error; before, the error was swallowed. Code that awaits either method should catch it. A call made before clerk-js loads now stays pending until it has loaded, rather than resolving at once, so it does not settle where clerk-js never loads, such as on the server without a headless Clerk instance, or when the clerk-js script fails to load. If a headless Clerk instance fails to load while a call is waiting, that call rejects.

  `handleRedirectCallback()` calls made while one is still running share it, so clerk-js handles the callback once. `<AuthenticateWithRedirectCallback />` catches the rejection itself, as upstream's does.

## 4.6.0

### Minor Changes

- bad24a0: Update Clerk dependencies to the Nov 20 releases: `@clerk/backend` 3.31.4 and `@clerk/shared` 4.48.3.

  **`signIn.clientTrustState` is available before Clerk loads.** As in `@clerk/react` 6.19.0, the `signIn` that `useSignIn()` returns has `clientTrustState` (`'new'`, `'known'` or `'pending'`), so a custom sign-in flow can read whether Clerk trusts the user's device. It is `undefined` until clerk-js has loaded, before the first factor is verified on instances with the Device Trust Status update, and when Device Trust is off.

  **Passed through from Clerk.** `OAuthConsentInfo` gains optional `clientRegistration` and `clientMetadataHost` fields, and the appearance types gain the `oauthConsentClientIdentity` and `listGroupItemCheckbox` elements. ChatGPT is a supported OAuth strategy. On the server, `createSignInToken()` accepts `secondFactorVerification` (`'fresh' | 'stale'`) and `expiresInSeconds` is optional; `users.getUserList()` no longer waits for the user count when the page already shows the total; `auth({ acceptsToken })` with a token type that doesn't match now returns an auth object whose `debug()` holds the same redacted data as the original, and `authenticateRequest()` warns on an invalid `acceptsToken`.

  clerk-js 6.46.x requests Frontend API version `2026-11-18`, and a session refresh when the tab regains focus can no longer overwrite newer state or set the session cookie again after sign-out. By default apps load clerk-js and `@clerk/ui` from the CDN by major version, so they get these from Clerk; apps that pin a script version, bundle `@clerk/ui` or pass their own `Clerk` must update those themselves.

## 4.5.0

### Minor Changes

- 32734c9: Update Clerk dependencies to the Nov 16 releases: `@clerk/backend` 3.30.0 and `@clerk/shared` 4.46.0.

  **`useReverification()` can pass what the reverification did.** As in `@clerk/shared` 4.46.0, `useReverification(fetcher, { passReverificationResult: true })` calls the fetcher with a `ReverificationResult` first (`undefined` on the first call), and the returned function takes the remaining arguments. clerk-js 6.44.0's reverification modal lets a user whose password was found in a data breach reverify by resetting it; `passwordReset` then holds the new password, which is already saved. Custom password change flows should use the option and not send the password again. With the option, `onNeedsReverification`'s `complete` takes the result to pass on, and the fetcher must accept `undefined` as its first argument. Options stored before they are passed use the new `UseReverificationResultOptions` type; `UseReverificationOptions`, `NeedsReverificationParameters` and calls without the option are unchanged. `ReverificationResult` and `NeedsReverificationResultParameters` are exported too, and the hook's telemetry reports the option, as `@clerk/react`'s does.

  **Passed through from Clerk.** `clerkClient()` gains the experimental `oauthApplications.__experimental_exchangeToken()`, an OAuth 2.0 Token Exchange (RFC 8693) for an OAuth application. Invalid input throws an `OAuthTokenExchangeError` (from `@clerk/backend/errors`) before any request is sent. `session.prepareFirstFactorVerification()` and `session.attemptFirstFactorVerification()` accept the `reset_password_email_code` and `reset_password_phone_code` strategies.

  The breached-password reset in the reverification modal, and a passkey sign-in that fails with `session_exists` now resuming the existing session, ship in clerk-js 6.44.0 and `@clerk/ui` 1.43.0. By default apps load clerk-js and `@clerk/ui` from the CDN by major version, so they get these from Clerk; apps that pin a script version, bundle `@clerk/ui` or pass their own `Clerk` must update those themselves.

## 4.4.0

### Minor Changes

- 7ca9eee: Update Clerk dependencies to the Nov 12 and Nov 14 releases: `@clerk/backend` 3.29.0 and `@clerk/shared` 4.45.1.

  **Session tokens need a `cat` header.** With `@clerk/backend` 3.28.0, a JWT without a `cat` header is no longer accepted as a session token. `clerkMiddleware()` treats such a request as signed out (reason `token-type-mismatch`), and `verifyToken()` from `@resonant-projects/clerk-solidjs/start/server` rejects with `token-invalid`. This includes OIDC `id_token`s issued by Clerk. Session tokens from Clerk already carry the header. Tests or tools that sign their own session tokens must add `cat: 'cl_B7d4PD111AAA'` to the JWT header.

  **Poppy discovery.** `clerkMiddleware({ poppy: true })` serves `/.well-known/poppy.json` and `/.well-known/oauth-protected-resource` from `clerkClient().artifacts.getPoppyJson()`, before authenticating, as `@clerk/nextjs` 7.10.0 does. A missing or malformed publishable key throws, as it does for every other request. Only GET is allowed; other methods get a 405. With `poppy` off, those paths are left to the app. Clerk marks `poppy` a preview that may change while the Personal Agent Protocol is a draft. Signed-in agent sessions now carry `agent` (`{ type: 'agent', sub, task_id? }`) on `auth()` and `event.locals.auth`, with or without `poppy`.

  **Passed through from Clerk.** `clerkClient()` gains `sessions.updateSession()`, `users.mergeUser()`, `artifacts.getPoppyJson()`, `startingAfter` on `users.getUserList()`, and `selfServeSsoEnabled` / `selfServeDirectorySyncEnabled` on `organizations.updateOrganization()`. `verifyWebhook()` from `@resonant-projects/clerk-solidjs/webhooks` narrows the `user.merged` event. `signIn.passkey()` and the legacy `signIn.authenticateWithPasskey()` accept `preferImmediatelyAvailableCredentials`, and `ClerkAPIResponseError` errors carry `meta.providerError`.

  The fixes in clerk-js 6.43.1 and `@clerk/ui` 1.42.6 ship in those packages. They include `handleRedirectCallback()` sharing one transfer when called again during an OAuth callback, and `<SignIn />` no longer showing "The External Account was not found." when a sign-up transfer is blocked. By default apps load clerk-js and `@clerk/ui` from the CDN by major version, so they get these fixes from Clerk; apps that pin a script version, bundle `@clerk/ui` or pass their own `Clerk` must update those themselves.

## 4.3.8

### Patch Changes

- 0f3febc: `@resonant-projects/clerk-solidjs/errors` now exports everything `@clerk/react/errors` does. Six exports were missing: `ClerkAPIResponseError`, `ClerkOfflineError`, `ClerkRuntimeError`, `EmailLinkErrorCodeStatus`, `isClerkRuntimeError` and `isReverificationCancelledError`. Each is re-exported from `@clerk/shared/error`, so `instanceof` checks and the type guards behave as they do in `@clerk/react`:

  ```ts
  import {
    ClerkOfflineError,
    isReverificationCancelledError
  } from '@resonant-projects/clerk-solidjs/errors';
  ```

## 4.3.7

### Patch Changes

- 514c86a: Update Clerk dependencies to the Nov 5 releases: `@clerk/backend` 3.27.0 and `@clerk/shared` 4.44.1. The `@resonant-projects/clerk-solidjs/webhooks` entry re-exports `@clerk/backend/webhooks`, so `verifyWebhook()` now narrows the Directory Sync events (`directoryGroup.created`, `.updated`, `.synced`, `.deleted`, `directoryGroupMembership.created` and `.deleted`) and exports `DirectoryGroupWebhookEvent` and `DirectoryGroupMembershipWebhookEvent`. The fixes in clerk-js 6.42.3 and `@clerk/ui` 1.42.4 ship in those packages, not in this one. These include `setActive({ session })` rejecting with a network error instead of signing the user out, and corrected labels for annual base fees. `setActive` already passes clerk-js rejections to the caller unchanged. By default apps load clerk-js and `@clerk/ui` from the CDN by major version, so they get these fixes from Clerk; apps that pin a script version, bundle `@clerk/ui` or pass their own `Clerk` must update those themselves.
- 5e4c8bd: `HandleSSOCallback` no longer leaves the user on the callback route when a step fails. With clerk-js 6.42.3, `setActive` rejects with a network error, and `finalize()` returns it as `error`, when it cannot confirm a new session; before, the component ignored a failed `finalize()` and left a failed activation of an existing session as an unhandled rejection. Now a failed `finalize()`, a failed activation of an existing session or a step that throws calls `navigateToSignIn` or `navigateToSignUp` for the flow of the step that failed, as a failed Protect challenge already does, so the user can try again. A failed `finalize()` keeps its error on `errors` from `useSignIn()` or `useSignUp()` and is logged in development builds; a failure `errors` does not carry is always logged with `console.error`. A `navigateToSignIn` or `navigateToSignUp` that throws is called once and logged, not retried. It also covers clerk-js signing out instead of activating a session its client does not list, even after reloading, which resolves without an error or a navigation: when `navigateToApp` was not called and the client does not list the session as signed in, the user goes back to the flow's page and the failure is logged. Each log is a fixed message naming the flow and the step that failed, plus a Clerk error code such as `network_error` when there is one; it never includes the error itself, its message, a session ID or a token. The component never navigates to the app for a session that was not activated, and once the app's navigation has started it leaves the route to the app.

## 4.3.6

### Patch Changes

- aac8ecd: Update Clerk dependencies to the Nov 3 releases: `@clerk/backend` 3.26.6 and `@clerk/shared` 4.44.0. `SignOutOptions` gains the internal option clerk-js uses for satellite sign-out; `signOut` already forwards options unchanged, so no code changes are needed. The Device Trust, Device Intelligence and custom OAuth provider fixes in these Clerk releases ship in clerk-js and `@clerk/ui`, not in this package. By default apps load both from the CDN by major version, so they get those fixes from Clerk; apps that pin a script version, bundle `@clerk/ui` or pass their own `Clerk` must update those themselves.

## 4.3.5

### Patch Changes

- 449bbbc: Update Clerk dependencies to the Oct 30 releases: `@clerk/backend` 3.26.5, `@clerk/shared` 4.43.1, `@clerk/clerk-js` 6.42.1, `@clerk/localizations` 4.24.4 and `@clerk/ui` 1.42.2. Picks up the longer Device Intelligence wait, the `getToken()` clock-skew fix and the wider `PasswordHasher` type.

## 4.3.4

### Patch Changes

- a46ab12: Update Clerk dependencies to the Oct 27 releases (`@clerk/backend` 3.26.4, `@clerk/shared` 4.43.0, `@clerk/clerk-js` 6.42.0, `@clerk/localizations` 4.24.3, `@clerk/ui` 1.42.1, `@clerk/testing` 2.2.52) and refresh `@tanstack/query-core` to 5.105.0. This brings in the optional `slackTeamIdHint` for Slack sign-in and sign-up (`signIn.sso()`, `signIn.create()`, `signUp.sso()`, `signUp.create()`, and the redirect/popup flows), `selfServeDirectorySyncEnabled` on organizations returned by `useOrganization()`, and clerk-js's fix for `getToken()` returning an expired token when the device clock runs behind.

## 4.3.3

### Patch Changes

- e00fd66: Update Clerk dependencies to the Oct 23 patch releases (`@clerk/backend` 3.26.2, `@clerk/shared` 4.41.1, `@clerk/clerk-js` 6.40.1, `@clerk/localizations` 4.24.1, `@clerk/ui` 1.41.2, `@clerk/testing` 2.2.50), and refresh `@tanstack/query-core` to 5.104.5 and `csstype` to 3.2.3.

## 4.3.2

### Patch Changes

- ebae4be: Update Clerk dependencies to the latest releases: `@clerk/backend` 3.26.1, `@clerk/shared` 4.41.0, `@clerk/clerk-js` 6.40.0, `@clerk/localizations` 4.24.0, `@clerk/ui` 1.41.1, and `@clerk/testing` 2.2.49.

  Gate sign-in `mfa.passkey` on Clerk load like the other MFA methods.

- 9bbb5a8: The `browser` field in `package.json` now just names the browser build of the main entry. It used to remap the server build that the `worker` condition chooses, so a bundler honouring both could give a worker the browser build. `exports` is unchanged.
- bb2a211: `<PricingTable>` hides its `fallback` once Clerk has loaded the plans. clerk-js marks the table's own element as ready, and the check looked only inside it, so the fallback stayed on screen beside the table.
- 0b227ac: Raise the `solid-js` peer dependency floor to `^1.9.8`.

  The package now relies on Solid behavior that fails on earlier `1.9.x` releases:
  the test suite reproduces `setStyleProperty is not a function` on `1.9.0` through
  `1.9.7`, while `1.9.8` is the oldest passing version we verified.

## 4.3.1

### Patch Changes

- 31b6d21: `clerkMiddleware()`'s `contentSecurityPolicy` fixes:

  - Keywords are quoted where the directive takes them, whatever their case, as CSP requires. In source lists, that is every keyword in CSP3, such as `wasm-unsafe-eval`, `report-sample` and `trusted-types-eval`, plus `inline-speculation-rules`. It also covers `script` in `require-trusted-types-for` and `none` and `allow-duplicates` in `trusted-types`. Unquoted, browsers ignored them. Policy names, `report-to` groups and hosts stay bare, and `trusted-types` policy names keep their case.
  - With `reportTo` and a `report-to` directive, the policy had two `report-to` directives, and browsers use the first, so reports never reached `reportTo`. `reportTo`'s group now replaces the directive.

## 4.3.0

### Minor Changes

- 598190c: Advanced composition, and clean-ups.

  - **`__experimental_asProvider` and `__experimental_Outlet`** on `UserButton` and `OrganizationSwitcher`: the component renders its children, and itself where its Outlet is, with its props, custom pages and menu items.
  - **`@resonant-projects/clerk-solidjs/internal`**, for frameworks built on this package, as `@clerk/react/internal`: `MultisessionAppSupport`, `useDerivedAuth`, `useRoutingProps`, `publishableKeyFromHost` and `setErrorThrowerOptions`.
  - **Headless runtimes:** with `experimental={{ runtimeEnvironment: 'headless' }}` and your own `Clerk`, the provider loads it without scripts, Clerk's UI or window globals. A failed load reports the `error` status.
  - **One ClerkProvider per tree** is checked through context. A provider inside another still throws, but separate roots and islands each get their own, and nothing is counted on the server.
  - **`useEmailLink`** returns plain functions, `startEmailLinkFlow(params)` and `cancelEmailLinkFlow()`, as `@clerk/react` does. The accessor style (`startEmailLinkFlow()(params)`) still works, with a deprecation warning. The flow is made when it starts, not in a memo, and is cancelled when the resource changes.
  - Custom page and menu item warnings are logged from an effect, not while building (so not on the server), and the portal handlers of removed pages are dropped.
  - `@solid-primitives/context` and `@solid-primitives/destructure` are no longer dependencies.

- 8658f11: Security and infrastructure options for `clerkMiddleware()`, as `@clerk/nextjs` has:

  - **`frontendApiProxy`** serves Clerk's Frontend API from your app, at `/__clerk` by default, for networks that block it. Unless you pass a `proxyUrl`, the browser uses the proxy too.
  - **`contentSecurityPolicy`** sets a `Content-Security-Policy` that allows Clerk, merged with your directives, with report-only and reporting options. In strict mode the per-request nonce is in `event.locals.clerkNonce`; pass it to SolidStart's `createHandler`.
  - **`debug`** logs each request's options, request state and auth, without credentials: keys cut short, cookies by name, URLs without parameter values, and headers that could carry a credential by name only.
  - **Netlify:** a handshake redirect on a development instance busts Netlify's cache, as the other Clerk SDKs do.
  - **`./start/server` in the browser:** a browser build gets a stand-in with the same exports, which throw when called. Route files can still import `auth` for their `"use server"` functions, and `@clerk/backend` stays out of the browser bundle.

## 4.2.0

### Minor Changes

- af08d4b: Billing, from a new `@resonant-projects/clerk-solidjs/experimental` entry. It is experimental in `@clerk/react` too, so its API can change in a minor release.

  - **Buttons:** `CheckoutButton`, `PlanDetailsButton` and `SubscriptionDetailsButton` open Clerk's billing drawers. Render them for a signed-in user, and with `for="organization"` only with an active organization.
  - **Hooks:**
    - `usePlans()`, `useStatements()`, `usePaymentAttempts()` and `usePaymentMethods()` page through billing data.
    - `useSubscription()` returns the user's or organization's subscription.
    - `useCheckout()`, with `CheckoutProvider`, drives a custom checkout from clerk-js's checkout signal.

    Params that can change are accessors.

  - **Payment form:** `PaymentElementProvider`, `PaymentElement` and `usePaymentElement()` render Stripe's payment form and submit it. Clerk loads Stripe.js itself.
  - The billing members of the Clerk instance (`billing`, `__experimental_checkout` and the drawer methods) are no longer stubs.

## 4.1.0

### Minor Changes

- cab18c1: The rest of `@clerk/react`'s components and hooks, apart from billing.

  - **Components:** `PricingTable` (its fallback waits until the plans are fetched), `APIKeys`, `UserAvatar`, `OAuthConsent`, `OAuthDeviceVerification` and `InviteMembersButton`.
  - **Hooks:**
    - `useAPIKeys()` pages through API keys.
    - `useOAuthConsent()` reads an OAuth application's consent info.
    - `useOAuthDeviceVerification()` looks up, approves or denies a device code.
    - `useOrganizationCreationDefaults()` returns the suggested organization defaults.

    Params that can change are accessors.

  - **The enable-organizations prompt:** on a development instance without organizations, `useOrganization()`, and `useOrganizationList()` with list params, ask Clerk once to offer turning them on.
  - **`UNSAFE_PortalProvider`:** renders Clerk's components and modals inside the element its `getContainer` returns, such as a dialog.
  - **`getToken()`** is exported from the root entry.

## 4.0.0

### Major Changes

- fee1896: Clerk Core 3's signal-based hooks, and the rest of the Clerk instance.

  - **Breaking: `useSignIn()` and `useSignUp()`** are Core 3's signal-based hooks, as in `@clerk/react` 6. They return `{ signIn, errors, fetchStatus }` and `{ signUp, errors, fetchStatus }`, kept current from clerk-js's signals. Their methods, such as `signIn.password()` and `signUp.verifications.sendEmailCode()`, wait for Clerk to load. On the server they return defaults. The resource and `errors` stay reactive when destructured; read `fetchStatus` from the result.

    The Core 2 hooks, with `isLoaded`, the client's resource and `setActive`, move to a new `./legacy` entry, like `@clerk/react/legacy`:

    ```diff
    -import { useSignIn } from '@resonant-projects/clerk-solidjs';
    +import { useSignIn } from '@resonant-projects/clerk-solidjs/legacy';
    ```

  - **New `useWaitlist()`:** `{ waitlist, errors, fetchStatus }`. Join with `waitlist.join({ emailAddress })`.
  - **New `useReverification(fetcher, options?)`:** wraps a call that may need the user to verify again. It opens Clerk's reverification modal, or calls `onNeedsReverification`, then runs the call once more.
  - **Clerk instance:** `useClerk()` now also has `authenticateWithBase()`, `authenticateWithSolana()`, `apiKeys`, `oauthApplication`, `uiVersion`, `openInviteMembers()` and the enable-organizations prompt. It can also mount the UserAvatar, APIKeys, OAuthConsent, OAuth device verification, SSO and directory sync components; their Solid components come in a later release. Calls made before clerk-js loads wait for it. `addListener()` keeps its options until then, and `__internal_getOption()` reads the provider's options until then. Errors loading clerk-js name this package.

- 9c0bcca: Session tasks, the SSO callback, and the 4.0 removals. See MIGRATION.md for each change.

  - **Breaking: `SignedIn`, `SignedOut` and `Protect` are removed.** Use `<Show when="signed-in">`, `<Show when="signed-out">` and `<Show when={{ role }}>` or `<Show when={(has) => …}>`, as in `@clerk/react` 6.
  - **Breaking: the Core 2 `afterSignInUrl` and `afterSignUpUrl` props are removed**, from `ClerkProvider`, the SolidStart provider and `clerkMiddleware()`. Use `signInFallbackRedirectUrl` and `signUpFallbackRedirectUrl`. `CLERK_AFTER_SIGN_IN_URL` and `CLERK_AFTER_SIGN_UP_URL` are no longer read.
  - **Breaking: ESM only.** The package has no CommonJS builds or `require` conditions. Each CommonJS entry carried its own copy of the Clerk contexts.
  - **Breaking: peers.** `solid-js` `^1.9`. `@solidjs/start` `^2` and `@solidjs/router` `>=0.16 <2` are optional peers, used by the `/start` entries.
  - **Breaking: `useClerk()()`'s `__unstable__environment`, `__unstable__setEnvironment` and `__unstable__updateProps` are removed.** Use the `__internal_` members.
  - **New: session tasks.** `TaskChooseOrganization`, `TaskResetPassword` and `TaskSetupMFA` mount Clerk's task components. `RedirectToTasks`, and `buildTasksUrl()` and `redirectToTasks()` on `useClerk()()`, send the user to them. Core 3 treats a session with pending tasks as signed out.
  - **New: `HandleSSOCallback`** finishes an OAuth or enterprise SSO sign-in or sign-up on its callback route with the Core 3 resources. It resolves a pending bot-protection check, then finalizes, transfers between sign-in and sign-up, or hands off to your sign-in or sign-up page. `useClerk()()` also gains `setProtectAssertion()` and the protect-check members it uses.

## 3.3.0

### Minor Changes

- 25267f2: SolidStart 2 server parity.

  - **h3 middleware:** `clerkMiddleware()` works as a SolidStart 2 h3 middleware: `createMiddleware([clerkMiddleware()])`. The `createMiddleware({ onRequest: [...] })` form, and calling it with a FetchEvent yourself, work as before.
  - **Response headers:** in both forms, Clerk's response headers (session-refresh cookies and `x-clerk-auth-*`) now reach every response, including 4xx and 5xx ones, errors and h3's 404. They used to be dropped from those.
  - **Options:** every `authenticateRequest()` option is forwarded, such as `organizationSyncOptions`, `satelliteAutoSync`, `clockSkewInMs`, `jwksCacheTtlInMs`, `skipJwksCache`, `headerType`, `issuer` and `machineSecretKey`. Options can come from a function called per request with `{ url, event }`.
  - **Env:** variables are read per request through `@clerk/shared/getEnvVariable`, which adds the `globalThis` fallback and reads the request's Cloudflare bindings, where nitro puts them. It also adds `CLERK_MACHINE_SECRET_KEY`, `CLERK_UNSAFE_DISABLE_DEVELOPMENT_MODE_CONSOLE_WARNING` and `CLERK_CHECKOUT_CONTINUE_URL`. `@clerk/backend` is now ^3.25.
  - **Typed `auth()`:** it is typed like `@clerk/backend`'s `GetAuthFnNoRequest`, so `const { userId } = auth()` type-checks. It takes `{ acceptsToken, treatPendingAsSignedOut }`. API keys, M2M tokens and OAuth access tokens are authenticated, and `auth({ acceptsToken: 'api_key' })` returns them. `auth()` with no options still returns the session object.
  - **Redirect helpers:** session auth objects have `redirectToSignIn()` and `redirectToSignUp()`. You can `throw` them from a `"use server"` query, and they come back to the current page.
  - **`event.locals.auth` typing:** add `/// <reference types="@resonant-projects/clerk-solidjs/start/env" />` to a `.d.ts` file to type `event.locals.auth` through `App.RequestEventLocals`. It replaces the old augmentation, which typed nothing. The typing is opt-in, so an app that declares its own `auth` there keeps compiling.
  - **New `./webhooks` entry:** it exports `verifyWebhook`.
  - **`/start/server` exports:** `clerkClient(options?)` takes optional options and reads the env when called. `/start/server` also exports `verifyToken`, `createClerkClient`, `reverificationError`, `reverificationErrorResponse` and the `ClerkMiddlewareOptions` type. A missing secret key or middleware now gives an actionable error.
  - **`/start` components:** `/start` exports `SignIn`, `SignUp`, `UserProfile`, `OrganizationProfile` and `OrganizationList` with path routing taken from the route that renders them. On a catch-all route they need no `path` prop, and the path follows the route's parameters.
  - **Navigation:** the SolidStart `ClerkProvider`'s navigation now resolves once the router has finished navigating. It used to resolve immediately, and its resolver list grew without bound.

## 3.2.0

### Minor Changes

- 7dfd051: Clerk Core 3 components and load status.

  - **`<Show>`**, also exported as `ClerkShow`, is Core 3's replacement for `SignedIn`, `SignedOut` and `Protect`. `when` takes `'signed-in'`, `'signed-out'`, a role, permission, feature or plan check, or a `has` predicate. It renders nothing until auth loads and creates its children only once they are authorized. `SignedIn`, `SignedOut` and `Protect` keep working as deprecated wrappers over it, so they no longer create protected children for unauthorized users. A bare `<Protect>` now shows its children to any signed-in user. Like `<Show>`, Protect renders nothing, not its fallback, while Clerk loads. The wrappers are removed in 4.0.
  - **Load status.** `ClerkLoading` now goes away when clerk-js fails to load, and the new `ClerkFailed` and `ClerkDegraded` cover the `error` and `degraded` states. `useAuth().getToken()` and `signOut()` wait for Clerk to be ready, and `getToken()` throws `clerk_runtime_not_browser` on the server instead of never resolving.
  - **Buttons** render on the server and before Clerk loads; a click before load runs once Clerk is ready. Your own element passed as the child gets the click instead of being wrapped in a second `<button>`. `initialValues`, `withSignUp`, `oauthFlow`, `appearance`, `unsafeMetadata` and the cross-flow redirect URLs reach Clerk instead of the DOM.
  - **UI components** render their element (tagged `data-clerk-component`) on the server and before load, and take a `fallback` that shows until Clerk has rendered. `Waitlist` is typed with `WaitlistProps`.
  - **`appearance`** is typed with Core 3's theme (`theme`, `options`, `variables`, `elements`, `captcha`) on `ClerkProvider` and every component; the Core 2 `baseTheme` and `layout` keys are type errors. No `@clerk/ui` install is needed for the types.
  - **`publishableKey`** is optional and falls back to `VITE_CLERK_PUBLISHABLE_KEY` or `CLERK_PUBLISHABLE_KEY`. A missing or malformed key now fails the render on the server too, not only in the browser.
  - The Core 2 `afterSignInUrl` and `afterSignUpUrl` props, which clerk-js 6 ignores, now stand in for the fallback redirect URLs with a deprecation warning. `RedirectToUserProfile`, `RedirectToOrganizationProfile` and `RedirectToCreateOrganization` warn that they are deprecated, and every redirect component runs once instead of again when a prop changes.
  - IsomorphicClerk follows `@clerk/react`'s `LoadedClerk` contract, exposes `status` and `on`/`off`, and passes `sdkMetadata` to clerk-js even under the SolidStart provider, which now identifies itself as `@resonant-projects/clerk-solidjs/start`. The SolidStart provider also reads the env proxy URL and telemetry settings. The experimental `__experimental_nextTask`, `__experimental_commerce` and `__experimental_mount`/`unmountPricingTable` members are removed.
  - Hooks record their telemetry event once, including `useUser`, `useSession` and `useSessionList`, which recorded none.
  - **Package:** a `development` build, `sideEffects: false` (nothing runs at import), `types` beside every export path, a `./package.json` export, every public prop type exported, and `engines.node >=22.12`.

## 3.1.0

### Minor Changes

- 400e553: Fix features that did not work against Clerk Core 3 and SolidStart 2.

  - Prop changes reach Clerk. Changing `appearance` or `localization` on `ClerkProvider`, or any prop of a mounted component, including custom pages and menu items, now updates it. Clerk Core 3 renamed the method this package called, so these changes were silently dropped.
  - `useOrganization` and `useOrganizationList` load their lists. Pages and infinite lists work like `@clerk/react`: they are cached and shared across components, keep the previous page while loading when `keepPreviousData` is set, and are cleared when the user signs out. `fetchPage` is new. `useOrganization().isLoaded` is no longer inverted, so `membership` and the lists resolve. The package no longer depends on `@tanstack/solid-query`, so a page change no longer suspends the nearest `<Suspense>`.
  - A session with pending tasks, such as choosing an organization, counts as signed out in `useAuth`, `<SignedIn>`, `<SignedOut>` and `<Protect>`, as in Clerk Core 3 and on the server. Pass `treatPendingAsSignedOut: false` to them to keep it signed in. `useSession().isSignedIn()` is `false` for such a session while `session()` still returns it, as in `@clerk/react`.
  - `has()` checks features, plans and reverification, requires every requested role and permission, adds the `org:` prefix, and returns `false` instead of throwing when called without a role or permission. `useAuth` adds `orgSlug` and `sessionClaims`.
  - `useUser` and `useSession` report `isSignedIn` as `undefined` while Clerk loads, instead of `true`.
  - SolidStart: the server's auth state reaches the browser before hydration, so signed-in content no longer flashes away, and the publishable key and URLs the middleware resolved reach the client. Clerk's response headers, including refreshed session cookies, reach the response.
  - clerk-js load errors are no longer stripped from production builds.

## 3.0.0

### Major Changes

- 0a68465: First release as `@resonant-projects/clerk-solidjs`, on Clerk Core 3.

  - The provider loads Clerk's prebuilt components from `@clerk/ui` after `clerk-js`, so `SignIn`, `UserButton` and the other components mount under Core 3. Pass `ui` to bundle `@clerk/ui`, or `prefetchUI={false}` to skip it.
  - `UserButton.MenuItems`, `UserButton.Action` and `UserButton.Link` add custom menu items. `UserButton.UserProfilePage`, `UserProfile.Page`, `OrganizationProfile.Page`, `OrganizationSwitcher.OrganizationProfilePage` and the matching `Link` components add custom pages. They take the same props as `@clerk/react`, and their icons and page bodies keep your app's context. `<UserProfileModal>` opens the profile modal with the same custom pages, for example on a given page with `__experimental_startPath`.
  - **Breaking:** `clerkJSUrl`, `clerkJSVersion` and `clerkJSVariant` are no longer `ClerkProvider` props. With the SolidStart provider, set `CLERK_JS_URL`, `CLERK_JS_VERSION`, `CLERK_UI_URL`, `CLERK_UI_VERSION` or `CLERK_PREFETCH_UI=false` instead.
  - **Breaking:** requires Node.js 22 or later.

## 2.3.0

### Minor Changes

- 275b27e: Upgrade deps and fix issues from the upgrade

## 2.2.0

### Minor Changes

- 766ec60: Added Waitlist component

## 2.1.0

### Minor Changes

- a8e40c2: Dependency updates

## 2.0.10

### Patch Changes

- 6d5f58a: Update dependencies

## 2.0.9

### Patch Changes

- f391fe1: Dependency updates

## 2.0.8

### Patch Changes

- 51f6e19: Update Dependencies

## 2.0.7

### Patch Changes

- 5277948: dependency bumps

## 2.0.6

### Patch Changes

- 35a819a: update dependencies

## 2.0.5

### Patch Changes

- 835699b: Update dependencies

## 2.0.4

### Patch Changes

- b4d4d47: Add some in-code documentation

## 2.0.3

### Patch Changes

- 97efc9e: Dependency updates
- dbe3a4a: Fix CI issues and isomorphic clerk updates

## 2.0.2

### Patch Changes

- cec1e6d: Update dependencies

## 2.0.1

### Patch Changes

- a6f51d8: Update deps

## 2.0.0

### Major Changes

- 69a85bd: Refactor solid start code

## 1.2.1

### Patch Changes

- c73195c: Update all deps

## 1.2.0

### Minor Changes

- b0f0f1c: Fixing reactive props

## 1.1.18

### Patch Changes

- fc47cbf: Fix reactivity, bump deps

## 1.1.17

### Patch Changes

- 41d8f77: Add capabilities to isomorphic clerk to match react

## 1.1.16

### Patch Changes

- 43bd09c: Use shared clerk functions

## 1.1.15

### Patch Changes

- efdef59: Update README to adjust support contact options

## 1.1.14

### Patch Changes

- f28555e: Bump dependencies

## 1.1.13

### Patch Changes

- 1b89ee5: Bump deps

## 1.1.12

### Patch Changes

- 1564e86: Bump deps

## 1.1.11

### Patch Changes

- 8011ddc: Bump dependencies

## 1.1.10

### Patch Changes

- 3413ae1: Bump dependencies

## 1.1.9

### Patch Changes

- 3ba313f: Bump dependencies

## 1.1.8

### Patch Changes

- 3c13e20: Bump deps

## 1.1.7

### Patch Changes

- fb84480: Bump dependencies

## 1.1.6

### Patch Changes

- 9e5638d: Updates @clerk/backend from 1.3.2 to 1.4.1. Updates @clerk/shared from 2.3.3 to 2.4.0

## 1.1.5

### Patch Changes

- 2df1e5d: Dependency updates

## 1.1.4

### Patch Changes

- fb0fce1: Dependency updates

## 1.1.3

### Patch Changes

- 4d256c4: Dependency updates, readme update

## 1.1.2

### Patch Changes

- a1dc7fa: Documentation updates

## 1.1.1

### Patch Changes

- 1ceeb17: Dependency updates

## 1.1.0

### Minor Changes

- 8a7e778: Change ownership to LLC

## 1.0.6

### Patch Changes

- 335f96e: Changing changelog implementation, fixing readme

## 1.0.5

### Patch Changes

- [#26](https://github.com/ian-pascoe/clerk-solidjs/pull/26) [`85df583`](https://github.com/ian-pascoe/clerk-solidjs/commit/85df583095dea1af29c377dff4a33a860f1c3a9f) Thanks [@dependabot](https://github.com/apps/dependabot)! - Dependency update & add provenance to npm

- [#28](https://github.com/ian-pascoe/clerk-solidjs/pull/28) [`eab768b`](https://github.com/ian-pascoe/clerk-solidjs/commit/eab768ba05047c6efa116fa07e22f1f927a23d41) Thanks [@ian-pascoe](https://github.com/ian-pascoe)! - Cleanup dependency graph

## 1.0.4

### Patch Changes

- [`b39bb70`](https://github.com/ian-pascoe/clerk-solidjs/commit/b39bb70cb2e1bef9f3eed71280540718271cd45a) Thanks [@ian-pascoe](https://github.com/ian-pascoe)! - Dependency updates

## 1.0.3

### Patch Changes

- [`b1f41ce`](https://github.com/ian-pascoe/clerk-solidjs/commit/b1f41ce733bcd386b4bf6875290f8af4afce9af8) Thanks [@ian-pascoe](https://github.com/ian-pascoe)! - Add customizable fields to components

- [`952d335`](https://github.com/ian-pascoe/clerk-solidjs/commit/952d335bfe853160f0ebc161644a2f0db920fe17) Thanks [@ian-pascoe](https://github.com/ian-pascoe)! - Finalize changes

## 1.0.2

### Patch Changes

- [`43d3559`](https://github.com/ian-pascoe/clerk-solidjs/commit/43d3559ead538c8f7b03ec79733692a455f16e7d) Thanks [@ian-pascoe](https://github.com/ian-pascoe)! - Fixing types and readme

## 1.0.1

### Patch Changes

- [`b6ed275`](https://github.com/ian-pascoe/clerk-solidjs/commit/b6ed2756ba211bc96a3378f973e688b3146e0ac6) Thanks [@ian-pascoe](https://github.com/ian-pascoe)! - Fix readme

## 1.0.0

### Major Changes

- [`da57f6f`](https://github.com/ian-pascoe/clerk-solidjs/commit/da57f6f0f355f65605d4922d47db81aea241fed8) Thanks [@ian-pascoe](https://github.com/ian-pascoe)! - First working version

### Minor Changes

- [`ac671d8`](https://github.com/ian-pascoe/clerk-solidjs/commit/ac671d8d7abefad6b6d02b0c9383461bab3cf97f) Thanks [@ian-pascoe](https://github.com/ian-pascoe)! - Got it working!!

### Patch Changes

- [`8567c8d`](https://github.com/ian-pascoe/clerk-solidjs/commit/8567c8dba59cb9ce7a6f6c095d688e38b7996014) Thanks [@ian-pascoe](https://github.com/ian-pascoe)! - Convert to monorepo

- [`17b1d72`](https://github.com/ian-pascoe/clerk-solidjs/commit/17b1d72459a0a3716011a9662b6d2785a6597e68) Thanks [@ian-pascoe](https://github.com/ian-pascoe)! - Tweak tsup
