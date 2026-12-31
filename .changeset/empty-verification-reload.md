---
'@resonant-projects/clerk-solidjs': patch
---

Calling `reload()` on a sign-in's `firstFactorVerification` or `secondFactorVerification` before Clerk has loaded now throws `reload() called before Clerk is loaded`. The message named `__internal_toSnapshot` instead.
