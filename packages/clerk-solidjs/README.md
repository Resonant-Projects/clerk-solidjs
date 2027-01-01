<div align="center">

<img src="https://raw.githubusercontent.com/Resonant-Projects/clerk-solidjs/master/assets/images/icon.svg" alt="clerk-solidjs">

---

_This is an unofficial community-led port of the [Clerk React SDK](https://www.npmjs.com/package/@clerk/react) for [SolidJS](https://solidjs.com)._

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
&#10004; [Custom menu items](#custom-menu-items-and-pages) in `<UserButton />`  
&#10004; [Custom pages](#custom-menu-items-and-pages) in `<UserProfile />`, `<UserButton />`, `<OrganizationProfile />` and `<OrganizationSwitcher />`  
&#10004; [Hooks](https://clerk.com/docs/references/react/use-user)\*

Server features in Vite start mode include [middleware](https://github.com/Resonant-Projects/clerk-solidjs/blob/master/packages/clerk-solidjs/SERVER.md#middleware)
and [the server-side `auth()` helper](https://github.com/Resonant-Projects/clerk-solidjs/blob/master/packages/clerk-solidjs/SERVER.md#the-auth-helper).

\* = Hooks with parameters have been altered to use the `Accessor<Params>` type for reactivity. For example:

```ts
useOrganizationList(() => ({ userMemberships: { infinite: true } }));
```

## Getting Started

### Prerequisites

- `solid-js` and `@solidjs/web` `^2.0.5`
- `@solidjs/router` `^2.0.0` for the `/start` UI entry
- Node.js `>=22.12` and ES modules

Use Clerk SolidJS v4 with Solid 1 or SolidStart. See [MIGRATION.md](https://github.com/Resonant-Projects/clerk-solidjs/blob/master/packages/clerk-solidjs/MIGRATION.md) for the v5 migration.

### Installation

```sh
npm install @resonant-projects/clerk-solidjs@^5 solid-js@^2 @solidjs/web@^2
```

For Solid 1 and SolidStart apps, install `@resonant-projects/clerk-solidjs@v4-latest`. We maintain v4 on `4.x` through June 17, 2027 with compatible dependency updates, critical fixes and security fixes. We also consider compatible Clerk API additions through March 31, 2027.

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

The Playwright suite runs against three example apps on a Clerk development
instance. Set `VITE_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`, then run
`pnpm run build` and `pnpm run e2e`. Set `E2E_APPS` to `basic`, `solid-vite`,
or `solid-start-mode` to run one example. The organization and billing specs
need those features enabled in the development instance.

## Usage

Clerk requires your application to be wrapped in the `<ClerkProvider />` context.

Set `VITE_CLERK_PUBLISHABLE_KEY` to your Publishable key in your `.env.local` file. `ClerkProvider` reads it, or `CLERK_PUBLISHABLE_KEY`, when you don't pass the `publishableKey` prop. A missing or malformed key fails the render, on the server too.

```tsx
import { ClerkProvider } from '@resonant-projects/clerk-solidjs';
import { render } from '@solidjs/web';
import App from './App';

render(
  () => (
    <ClerkProvider publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}>
      <App />
    </ClerkProvider>
  ),
  document.getElementById('app')!
);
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
import { ClerkShow } from '@resonant-projects/clerk-solidjs';
import { Show } from 'solid-js';

<ClerkShow when={{ role: 'org:admin' }} fallback={<p>Admins only</p>}>
  <Show when={settings()}>{(s) => <AdminPanel settings={s()} />}</Show>
</ClerkShow>;
```

4.0 removed `SignedIn`, `SignedOut` and `Protect`; see
[MIGRATION.md](https://github.com/Resonant-Projects/clerk-solidjs/blob/master/packages/clerk-solidjs/MIGRATION.md).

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
const canManageMembers = () => has({ permission: 'org:sys_memberships:manage' });
const isPro = () => has({ plan: 'pro' });
```

### Custom sign-in and sign-up flows

`useSignIn()`, `useSignUp()` and `useWaitlist()` are Clerk Core 3's
signal-based hooks, as in `@clerk/react` 6. Each returns the resource,
`errors` and `fetchStatus`, kept current from clerk-js. Their methods wait for
Clerk to load, so a form can call them right away. On the server they return
defaults.

The resource and `errors` stay reactive when destructured. `fetchStatus` is a
string, so read it from the result:

```tsx
import { useSignIn } from '@resonant-projects/clerk-solidjs';
import { useNavigate } from '@solidjs/router';
import { createSignal, Show } from 'solid-js';

export default function SignInForm() {
  const state = useSignIn();
  const { signIn, errors } = state;
  const navigate = useNavigate();
  const [identifier, setIdentifier] = createSignal('');
  const [password, setPassword] = createSignal('');

  const submit = async (event: SubmitEvent) => {
    event.preventDefault();
    await signIn.password({ identifier: identifier(), password: password() });
    if (signIn.status === 'complete') {
      await signIn.finalize({ navigate: () => navigate('/') });
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)}>
      <input onInput={(e) => setIdentifier(e.currentTarget.value)} />
      <Show when={errors.fields.identifier}>{(e) => <p>{e().message}</p>}</Show>
      <input type="password" onInput={(e) => setPassword(e.currentTarget.value)} />
      <button disabled={state.fetchStatus === 'fetching'}>Sign in</button>
    </form>
  );
}
```

The Core 2 hooks, with `isLoaded`, the client's `signIn` or `signUp` and
`setActive`, are in `@resonant-projects/clerk-solidjs/legacy`, like
`@clerk/react/legacy`.

### Components and hooks

See [Components](https://github.com/Resonant-Projects/clerk-solidjs/blob/master/packages/clerk-solidjs/COMPONENTS.md) for SSO callbacks, reverification, billing,
custom pages and menus, Outlets, and email links.

### Clerk UI script

Clerk Core 3 loads the prebuilt components from `@clerk/ui`. The provider loads it from Clerk's CDN
after `clerk-js`. To bundle it instead, pass `ui` from `@clerk/ui`; to skip it (for example when you
only use hooks and control components), pass `prefetchUI={false}`. With the start-mode provider,
`CLERK_JS_URL`, `CLERK_JS_VERSION`, `CLERK_UI_URL`, `CLERK_UI_VERSION` and `CLERK_PREFETCH_UI=false`
configure the scripts.

### Server integration

See [Server integration](https://github.com/Resonant-Projects/clerk-solidjs/blob/master/packages/clerk-solidjs/SERVER.md) for start-mode middleware, `auth()`,
webhooks, and route-aware components.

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

[Vite example](/examples/solid-vite): a client-only Solid 2 app on Vite and `@solidjs/router`.

### Vite start mode

[Start-mode example](/examples/solid-start-mode): Solid 2 SSR, server functions, and API routes.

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
