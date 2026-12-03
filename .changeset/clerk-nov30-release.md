---
'@resonant-projects/clerk-solidjs': minor
---

Update `@clerk/backend` to 3.34.0. `verifyToken()` and SolidStart authentication now support ES256-signed tokens and Clerk instances with multiple signing keys.

When `CLERK_JWT_KEY` uses a different algorithm from the token, verification can fetch the matching key from Clerk if a secret key is configured. Session cookies signed by a key that has left Clerk's key set now trigger a handshake when possible. If the request cannot start a handshake, Clerk signs it out with `session-token-kid-mismatch`.
