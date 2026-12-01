---
'@resonant-projects/clerk-solidjs': minor
---

Update Clerk dependencies to the Nov 25 releases: `@clerk/backend` 3.33.1 and `@clerk/shared` 4.50.0.

**Passed through from Clerk.** `useSignUp()`'s `signUp.create()` accepts a `channel`. With `strategy: 'phone_code'` and a `phoneNumber`, it creates the sign-up and sends the code over that channel, such as `'whatsapp'`, in one request. `signUp.update()` accepts a `password`, so a custom flow can set one on a sign-up created without it, such as one started from an invitation. Both reach clerk-js unchanged, also when called before Clerk loads. `useOAuthConsent()`'s consent info has an optional `maxOrganizations`, the most organizations one consent can grant. Clerk sets it to `1` unless the instance allows more. It can be `undefined`, so handle that before enforcing a limit.

A session token whose header or payload is JSON but not an object is now an invalid token. `clerkMiddleware()` signs out a request that sends one as a Bearer token, with reason `token-invalid`. A request that sends one in the session cookie gets a signed-out state or a handshake redirect. Now `verifyToken()` rejects it with a `TokenVerificationError` whose reason is `token-invalid`. Before, `verifyToken()` threw a `TypeError` for a `null` header.

clerk-js 6.48 and `@clerk/ui` 1.46.0 let `<OAuthConsent />` grant access to several organizations at once, up to the instance's limit. They also stop refreshing tokens in the background for a session that was removed or signed out. `authenticateWithPopup()` refuses an identity provider URL that is not `http:` or `https:`. `user.update({ unsafeMetadata })` replaces the metadata in one request, and keeps a key set to `null` as `null`. To remove a key, leave it out. By default apps load clerk-js and `@clerk/ui` from the CDN by major version, so they get these from Clerk. Apps that pin a script version, bundle `@clerk/ui` or pass their own `Clerk` must update those themselves.
