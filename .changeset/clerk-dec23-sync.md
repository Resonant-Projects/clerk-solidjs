---
'@resonant-projects/clerk-solidjs': patch
---

Update `@clerk/backend` to 3.41.0 (plus the test dependency `@clerk/testing` 2.3.22). Clerk's other packages are already at their latest releases.

**Passed through from Clerk.**

- `clerkClient().organizations` adds `searchOrganizations()`, which filters organizations by metadata, member, name, slug or creation date and pages with a cursor. `getOrganizationList()` is unchanged.
- `Organization` adds `missingMemberWithElevatedPermissions`, which is set when you search with `includeMissingMemberWithElevatedPermissions: true`.
