---
'@resonant-projects/clerk-solidjs': minor
---

Update Clerk dependencies to the Dec 17 releases: `@clerk/backend` 3.40.0 and `@clerk/shared` 4.55.0 (plus dev/test dependencies `@clerk/clerk-js` 6.50.6, `@clerk/ui` 1.48.0, `@clerk/localizations` 4.30.0 and `@clerk/testing` 2.3.21).

**`useReverification()` accepts `prefill`, from `@clerk/shared` 4.54.0.** It is called with the call's arguments when reverification is needed. When the user resets a breached or compromised password to reverify, Clerk's modal saves `prefill`'s `passwordReset.newPassword` instead of asking for the new password again. Custom `onNeedsReverification` handlers receive the value as `prefill`. If `prefill` throws, the call rejects with that error and no modal opens. `UseReverificationOptions` and `UseReverificationResultOptions` take an optional type parameter for the call's arguments, so existing uses keep compiling.

**Passed through from Clerk.**
- `@clerk/backend` 3.40.0: `clerkClient.enterpriseConnections` adds `createEnterpriseConnectionTestRun()` and `getEnterpriseConnectionTestRunList()`.
- `@clerk/shared` 4.55.0: after a failed verification check, sign-in and sign-up show a reference users can send to support, styled with the new `protectCheckReferenceBox`, `protectCheckReferenceLabel` and `protectCheckReference` appearance elements. Claude is a supported OAuth provider strategy.
- `@clerk/shared` 4.54.0: custom-scheme deep links passed to a custom `routerPush` or `routerReplace` keep every `null` in the URL.
