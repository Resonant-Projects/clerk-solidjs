---
'@resonant-projects/clerk-solidjs': patch
---

`setActive()` now rejects with an `Error` when no Clerk instance is available, such as during server rendering. The message says that `setActive()` cannot run without one and leaves out your session and organization parameters. Before, the promise rejected with `undefined`. If your code catches that rejection and checks for `undefined`, check for an `Error` instead. When a Clerk instance exists, `setActive()` still forwards your parameters and passes on Clerk's own result or rejection unchanged.
