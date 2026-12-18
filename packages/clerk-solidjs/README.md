<div align="center">

<img src="https://raw.githubusercontent.com/Resonant-Projects/clerk-solidjs/master/assets/images/icon.svg" alt="clerk-solidjs">

---

_This is an unofficial community-led port of the [Clerk React SDK](https://www.npmjs.com/package/@clerk/react) for [SolidJS](https://solidjs.com) and [SolidStart](https://start.solidjs.com)._

_Maintained by Resonant Projects as a hard fork of [`clerk-solidjs`](https://github.com/spiritledsoftware/clerk-solidjs) by Ian Pascoe, which is no longer published._

[![Clerk documentation](https://img.shields.io/badge/documentation-clerk-lavender.svg?style=for-the-badge&logo=clerk)](https://clerk.com/docs?utm_source=github&utm_medium=clerk_solidjs)

### Released on NPM

[![NPM version](https://img.shields.io/npm/v/@resonant-projects/clerk-solidjs.svg?style=for-the-badge&logo=npm)](https://www.npmjs.com/package/@resonant-projects/clerk-solidjs)
[![NPM Downloads](https://img.shields.io/npm/dm/@resonant-projects/clerk-solidjs?style=for-the-badge)
](https://www.npmjs.com/package/@resonant-projects/clerk-solidjs)

### Maintained on GitHub

[![GitHub stars](https://img.shields.io/github/stars/Resonant-Projects/clerk-solidjs.svg?style=for-the-badge)](https://github.com/Resonant-Projects/clerk-solidjs/stargazers)
[![GitHub watchers](https://img.shields.io/github/watchers/Resonant-Projects/clerk-solidjs.svg?style=for-the-badge)](https://github.com/Resonant-Projects/clerk-solidjs/watchers)
[![GitHub license](https://img.shields.io/github/license/Resonant-Projects/clerk-solidjs.svg?style=for-the-badge)](https://github.com/Resonant-Projects/clerk-solidjs/blob/master/LICENSE)
[![GitHub forks](https://img.shields.io/github/forks/Resonant-Projects/clerk-solidjs.svg?style=for-the-badge)](https://github.com/Resonant-Projects/clerk-solidjs/forks)
[![GitHub issues](https://img.shields.io/github/issues/Resonant-Projects/clerk-solidjs.svg?style=for-the-badge)](https://github.com/Resonant-Projects/clerk-solidjs/issues)
[![GitHub pull requests](https://img.shields.io/github/issues-pr/Resonant-Projects/clerk-solidjs.svg?style=for-the-badge)](https://github.com/Resonant-Projects/clerk-solidjs/pulls)
[![GitHub contributors](https://img.shields.io/github/contributors/Resonant-Projects/clerk-solidjs.svg?style=for-the-badge)](https://github.com/Resonant-Projects/clerk-solidjs/graphs/contributors)
![GitHub last commit](https://img.shields.io/github/last-commit/Resonant-Projects/clerk-solidjs.svg?style=for-the-badge)

[![pnpm](https://img.shields.io/badge/maintained%20with-pnpm-yellow.svg?style=for-the-badge&logo=pnpm)](https://pnpm.io/)
[![turborepo](https://img.shields.io/badge/built%20with-turborepo-cc00ff.svg?style=for-the-badge&logo=turborepo)](https://turborepo.org/)

</div>

---

## Overview

Clerk is the easiest way to add authentication and user management to your application. Add sign up, sign in, and profile management to your application in minutes.

## Features

This project tracks [Clerk Core 3](https://clerk.com/docs) and `@clerk/react`:  
&#10004; SSR support  
&#10004; [Components](https://clerk.com/docs/components/overview), with the prebuilt UI loaded from `@clerk/ui`  
&#10004; [Custom menu items](https://github.com/Resonant-Projects/clerk-solidjs/blob/4.x/packages/clerk-solidjs/USAGE.md#custom-menu-items-and-pages) in `<UserButton />`<br>
&#10004; [Custom pages](https://github.com/Resonant-Projects/clerk-solidjs/blob/4.x/packages/clerk-solidjs/USAGE.md#custom-menu-items-and-pages) in `<UserProfile />`, `<UserButton />`, `<OrganizationProfile />` and `<OrganizationSwitcher />`<br>
&#10004; [Hooks](https://clerk.com/docs/references/react/use-user)\*

Plus additional features for SolidStart:  
&#10004; [Middleware](https://github.com/Resonant-Projects/clerk-solidjs/blob/4.x/packages/clerk-solidjs/USAGE.md#middleware)<br>
&#10004; [Server-side `auth()` helper](https://github.com/Resonant-Projects/clerk-solidjs/blob/4.x/packages/clerk-solidjs/USAGE.md#the-auth-helper)

\* = Hooks with parameters have been altered to use the `Accessor<Params>` type for reactivity. For example:

```ts
useOrganizationList(() => ({ userMemberships: { infinite: true } }));
```

## Getting Started

### Prerequisites

- SolidJS `^1.9.8`
- SolidStart `^2` and `@solidjs/router` `>=0.16 <2`, for the `/start`
  entries (optional otherwise)
- Node.js `>=22.12`
- An ES module build: 4.0 ships ESM only

Upgrading from 3.x? See [MIGRATION.md](./MIGRATION.md).

### Installation

We maintain v4 on `4.x` through June 17, 2027 with compatible dependency updates, critical fixes and security fixes. We also consider compatible Clerk API additions through March 31, 2027.

```sh
npm install @resonant-projects/clerk-solidjs@v4-latest
# or
yarn add @resonant-projects/clerk-solidjs@v4-latest
# or
pnpm add @resonant-projects/clerk-solidjs@v4-latest
# or
bun add @resonant-projects/clerk-solidjs@v4-latest
```

### Build

```sh
pnpm run build
```

To build the package in watch mode, run the following:

```sh
pnpm run dev
```

### Testing

Run the unit and package checks from the repository root:

```sh
pnpm run test
pnpm run lint
pnpm run type-check
pnpm --filter @resonant-projects/clerk-solidjs run publint
pnpm --filter @resonant-projects/clerk-solidjs run attw
```

The Playwright suite targets `examples/basic` against a real Clerk development
instance. Set `VITE_CLERK_PUBLISHABLE_KEY` (or `CLERK_PUBLISHABLE_KEY`) and
`CLERK_SECRET_KEY`, then build the example and run:

```sh
pnpm run build
pnpm run e2e
```

In GitHub Actions, the E2E workflow reads the publishable key from
`VITE_CLERK_PUBLISHABLE_KEY` as either a secret or a repository variable, and
maps it to both env names that the example and tests accept.

It runs against both example apps: `examples/basic` (SolidStart, where it also
checks the middleware, `auth()` and API routes) and `examples/solid-vite` (a
client-only app on Vite and `@solidjs/router`). `E2E_APPS=basic pnpm run e2e`
runs only the SolidStart app. The organization spec needs Organizations turned
on in the instance, and the billing spec needs billing for users with a public
plan; each is skipped, and says why, when its feature is off. CI also runs the
SolidStart app on the oldest SolidStart and `@solidjs/router` the peer ranges
allow, and a weekly workflow runs everything on the newest `@clerk/*` packages.

## Usage

Clerk requires your application to be wrapped in the `<ClerkProvider />` context.

Set `VITE_CLERK_PUBLISHABLE_KEY` to your Publishable key in your `.env.local` file. `ClerkProvider` reads it, or `CLERK_PUBLISHABLE_KEY`, when you don't pass the `publishableKey` prop. A missing or malformed key fails the render, on the server too.

```tsx
// App.tsx

import { Router } from '@solidjs/router';
import { FileRoutes } from '@solidjs/start/router';
import { Suspense } from 'solid-js/web';
import { ClerkProvider } from '@resonant-projects/clerk-solidjs';

import './app.css';

export default function App() {
  return (
    <Router
      root={(props) => (
        <ClerkProvider
          publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}
        >
          <Suspense>{props.children}</Suspense>
        </ClerkProvider>
      )}
    >
      <FileRoutes />
    </Router>
  );
}
```

Once you have wrapped your app in `<ClerkProvider />` you can access hooks and components.

```tsx
import {
  ClerkFailed,
  ClerkLoading,
  Show,
  SignInButton,
  UserButton,
  useAuth
} from '@resonant-projects/clerk-solidjs';

export default function MyComponent() {
  const { userId } = useAuth();

  return (
    <div>
      <ClerkLoading>
        <p>Loading...</p>
      </ClerkLoading>
      <ClerkFailed>
        <p>Sign-in is unavailable right now.</p>
      </ClerkFailed>
      <Show when="signed-in" fallback={<SignInButton />}>
        <UserButton fallback={<span>Loading account...</span>} />
        <p>Welcome, {userId()}</p>
      </Show>
    </div>
  );
}
```

### `<Show>`

`<Show>` is Clerk Core 3's replacement for `SignedIn`, `SignedOut` and
`Protect`. `when` takes `'signed-in'`, `'signed-out'`, an authorization check
such as `{ role: 'org:admin' }`, `{ permission: 'org:billing:manage' }`,
`{ feature: 'premium' }` or `{ plan: 'pro' }`, or a function that receives
`has`. It renders nothing until auth has loaded, renders `fallback` when `when`
does not hold, and only creates its children once they are authorized, so their
effects and fetches never run for the wrong user.

It shares its name with solid-js's `Show`. In a file that uses both, import
Clerk's as `ClerkShow`:

```tsx
import { Show } from 'solid-js';
import { ClerkShow } from '@resonant-projects/clerk-solidjs';

<ClerkShow when={{ role: 'org:admin' }} fallback={<p>Admins only</p>}>
  <Show when={settings()}>{(s) => <AdminPanel settings={s()} />}</Show>
</ClerkShow>;
```

4.0 removed `SignedIn`, `SignedOut` and `Protect`; see
[MIGRATION.md](./MIGRATION.md).

### Loading state

`ClerkLoading` shows while Clerk loads, including in the server render.
`ClerkLoaded` shows once Clerk is ready, `ClerkFailed` if clerk-js failed to
load (a blocked script, for example), and `ClerkDegraded` if it loaded but part
of it is not working. `useAuth().getToken()` and `signOut()` wait until Clerk is
ready; on the server, `getToken()` throws `clerk_runtime_not_browser`.

### Buttons and components

`SignInButton`, `SignUpButton`, `SignOutButton` and `SignInWithMetamaskButton`
render on the server and before Clerk loads; a click before then runs once Clerk
is ready. Pass text, or your own element, as the only child. Your element gets
the click handler instead of being wrapped in another button:

```tsx
<SignInButton mode="modal" initialValues={{ emailAddress: email() }}>
  <button class="btn-primary">Log in</button>
</SignInButton>
```

`SignOutButton` without `redirectUrl` goes to your `afterSignOutUrl`;
`@clerk/react`'s goes to `/`.

`SignIn`, `UserButton` and the other Clerk components render their element on
the server too, and take a `fallback` that shows until Clerk has rendered.

### Appearance

`appearance` is typed with Clerk Core 3's theme on `ClerkProvider` and every
component: `theme`, `options`, `variables`, `elements` and `captcha`. The Core 2
`baseTheme` and `layout` keys are type errors. With a bundled `ui` from
`@clerk/ui`, `appearance` follows that version's types.

For redirects after sign-in and sign-up, use `signInFallbackRedirectUrl`,
`signUpFallbackRedirectUrl` and their `Force` variants. 4.0 removed the Core 2
`afterSignInUrl` and `afterSignUpUrl`.

### Signed-in state and authorization

`useAuth()` follows Clerk Core 3. A session that still has tasks to finish, such
as choosing an organization or setting up MFA, counts as signed out. Pass
`treatPendingAsSignedOut: false` to `useAuth` or `<Show>` to treat it as signed
in instead. `<TaskChooseOrganization>`, `<TaskResetPassword>` and
`<TaskSetupMFA>` let the user finish those tasks, and `<RedirectToTasks>` or
`useClerk()().redirectToTasks()` sends them to Clerk's task pages.
`useSession().isSignedIn()` is `false` for such a session, while `session()`
still returns it, as in `@clerk/react`.

`has()` checks roles, permissions, features, plans and reverification together,
and returns `false` for anything it cannot confirm. Call it inside JSX or a memo
to keep it reactive.

```tsx
const { isSignedIn, has } = useAuth();
const canManageMembers = () =>
  has({ permission: 'org:sys_memberships:manage' });
const isPro = () => has({ plan: 'pro' });
```

### More examples

The [v4 usage guide](https://github.com/Resonant-Projects/clerk-solidjs/blob/4.x/packages/clerk-solidjs/USAGE.md) covers custom sign-in and sign-up flows,
SSO callbacks, reverification, billing, custom menus, email links, SolidStart
middleware, server-side authentication, webhooks and routing.

## For framework authors

`@resonant-projects/clerk-solidjs/internal` has what `@clerk/react/internal` offers frameworks built
on it. Its API can change in a minor release:

- `MultisessionAppSupport` renders its children again, from scratch, when the active session changes.
- `useDerivedAuth(() => authObject)` gives `useAuth`'s state for an auth object you have.
- `useRoutingProps(name, props, routingOptions)` applies Clerk's routing defaults and checks.
- `publishableKeyFromHost` and `setErrorThrowerOptions`.

For a runtime without a browser window, such as a browser extension's service worker, pass your own
`Clerk` instance or constructor with `experimental={{ runtimeEnvironment: 'headless' }}`. The
provider then loads it without fetching scripts or Clerk's UI, and without setting window globals.

One `ClerkProvider` per tree: a provider inside another throws. Separate roots, such as islands,
each get their own.

## Examples

### Basic

[Basic example](/examples/basic): SolidStart, with server rendering, `clerkMiddleware` and `auth()`.

### Vite

[Vite example](/examples/solid-vite): a client-only Solid app on Vite and `@solidjs/router`.

## Support

You can get in touch in any of the following ways:

- Create a [GitHub Issue](https://github.com/Resonant-Projects/clerk-solidjs/issues)
- Create a [GitHub Discussion](https://github.com/Resonant-Projects/clerk-solidjs/discussions)

## Contributing

We're open to all community contributions! If you'd like to contribute in any way, please read [our contribution guidelines](https://github.com/Resonant-Projects/clerk-solidjs/blob/master/docs/CONTRIBUTING.md).

## Security

`clerk-solidjs` follows good practices of security, but 100% security cannot be assured.

`clerk-solidjs` is provided **"as is"** without any **warranty**. Use at your own risk.

_For more information and to report security issues, please refer to our [security documentation](https://github.com/Resonant-Projects/clerk-solidjs/blob/master/docs/SECURITY.md)._

## License

This project is licensed under the **MIT license**.

See [LICENSE](https://github.com/Resonant-Projects/clerk-solidjs/blob/master/LICENSE) for more information.
