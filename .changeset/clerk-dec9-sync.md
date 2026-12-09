---
'@resonant-projects/clerk-solidjs': minor
---

Update Clerk dependencies to the Dec 3–6 releases: `@clerk/backend` 3.36.2 and `@clerk/shared` 4.53.0 (plus dev/test dependencies `@clerk/clerk-js` 6.50.1, `@clerk/ui` 1.47.2, `@clerk/localizations` 4.29.2, and `@clerk/testing` 2.3.15).

**Upstream change in `@clerk/backend` 3.36.0 (ES256 removal).** `@clerk/backend` 3.36.0 removed the ES256 token verification support introduced in 3.34.0. `verifyToken()` and `clerkMiddleware()` now reject ES256-signed tokens with `token-invalid-algorithm` (only `RS256`, `RS384`, and `RS512` are supported). `jwtKey` no longer accepts P-256 public keys, and a configured `jwtKey` is now always used without falling back to JWKS.

**Passed through from Clerk.**
- `@clerk/backend` 3.36.1 / 3.36.2: `verifyToken()` now rejects OAuth 2.0 JWT access tokens with a descriptive `token-invalid` error directing callers to `authenticateRequest()`, and the `headerType` option is deprecated.
- `@clerk/shared` 4.52.0 / 4.53.0: `OrganizationResource` exposes experimental organization access-policy methods; `ClerkAPIError.meta` adds `lockoutExpiresInSeconds`; `localization.unstable__errors` adds `verification_failed`.
- `clerk-js` 6.49.0–6.50.1 and `@clerk/ui` 1.47.x: UI and localization fixes for lockout messaging, duplicate OTP submissions, and the email verification link page. Apps loading Clerk from the CDN receive these automatically; apps that pin script versions or bundle `@clerk/ui` must update those separately.
