# Components

### SSO callbacks

Render `<HandleSSOCallback>` on the route an OAuth or enterprise SSO provider
redirects back to, such as `src/routes/sso-callback.tsx`. It finishes the
sign-in or sign-up with the Core 3 resources: it resolves a pending
bot-protection check, then finalizes, transfers between sign-in and sign-up,
or calls `navigateToSignIn` or `navigateToSignUp` when another step is needed.

```tsx
import { HandleSSOCallback } from '@resonant-projects/clerk-solidjs';
import { useNavigate } from '@solidjs/router';

export default function SSOCallback() {
  const navigate = useNavigate();
  return (
    <HandleSSOCallback
      navigateToApp={({ decorateUrl }) => {
        // For Safari's cookie cap, decorateUrl can return a Clerk URL.
        const url = decorateUrl('/');
        if (url.startsWith('http')) window.location.href = url;
        else navigate(url);
      }}
      navigateToSignIn={() => navigate('/sign-in')}
      navigateToSignUp={() => navigate('/sign-up')}
    />
  );
}
```

### Reverification

`useReverification(fetcher)` wraps a call that may need the user to verify
again, such as one to a server function that returns `reverificationError()`.
It opens Clerk's reverification modal, then runs the call again once the user
has verified. Pass `onNeedsReverification` to show your own prompt instead.
For a password change, `prefill` gets the call's arguments and can return
`{ passwordReset: { newPassword, signOutOfOtherSessions } }`. A user who
resets a breached password to verify then isn't asked for the new password
again.

```tsx
const { user } = useUser();
const setPrimaryEmail = useReverification((emailAddressId: string) =>
  user()!.update({ primaryEmailAddressId: emailAddressId })
);
```

### More components and hooks

As in `@clerk/react`:

- `<PricingTable>` shows your plans; its `fallback` stays until Clerk has
  fetched them.
- `<APIKeys>` manages API keys, and `useAPIKeys()` pages through them:
  `useAPIKeys(() => ({ subject: organization()?.id }))`.
- `<UserAvatar>` is the signed-in user's avatar.
- `<OAuthConsent>` and `useOAuthConsent()` cover an OAuth application's
  consent screen. `<OAuthDeviceVerification>` and
  `useOAuthDeviceVerification()` cover the device flow: `lookup`, then
  `approve` or `deny`.
- `<InviteMembersButton>` opens the invite-members modal.
- `useOrganizationCreationDefaults()` suggests a new organization's name and
  slug, when the instance has that turned on.
- `getToken()` returns the session token outside any component.

Hook params that can change are accessors, and results are accessors, as in
the other hooks. On a development instance without organizations,
`useOrganization()` and `useOrganizationList()` with list params trigger
Clerk's prompt to turn them on.

Wrap part of the app in `<UNSAFE_PortalProvider getContainer={() => el}>` to
render Clerk's components, popovers and modals inside `el`, such as a dialog,
instead of `document.body`.

### Billing (experimental)

Billing is experimental in `@clerk/react` too, so it has its own entry, and its
API can change in a minor release:

```tsx
import { Show } from '@resonant-projects/clerk-solidjs';
import { CheckoutButton, usePlans } from '@resonant-projects/clerk-solidjs/experimental';
import { For } from 'solid-js';

const Plans = () => {
  const plans = usePlans(() => ({ for: 'user' }));
  return (
    <Show when="signed-in">
      <For each={plans.data()}>
        {(plan) => (
          <CheckoutButton planId={plan.id} planPeriod="month">
            {`Choose ${plan.name}`}
          </CheckoutButton>
        )}
      </For>
    </Show>
  );
};
```

- `<CheckoutButton>`, `<PlanDetailsButton>` and `<SubscriptionDetailsButton>`
  open Clerk's billing drawers.
- `usePlans()`, `useStatements()`, `usePaymentAttempts()` and
  `usePaymentMethods()` page through billing data, as `useAPIKeys()` does.
  `useSubscription()` returns the current subscription.
- `useCheckout(() => ({ planId, planPeriod }))` drives a custom checkout:
  `checkout.start()`, `confirm()` and `finalize()`. `<CheckoutProvider>` can
  supply its options instead.
- `<PaymentElementProvider>`, `<PaymentElement>` and `usePaymentElement()`
  render Stripe's payment form and submit it. Clerk loads Stripe.js itself.

Render the buttons and `useCheckout()` for a signed-in user, and with
`for="organization"` only with an active organization. Otherwise they throw to
the nearest `Errored`. The hooks wait until billing is on for the payer.

### Custom menu items and pages

The components take the same children as `@clerk/react`. Icons and page bodies render
through Solid's `<Portal>` from inside the Clerk component, so your app's context
(router, theme, data clients) is available in them.

```tsx
import { UserButton } from '@resonant-projects/clerk-solidjs';

<UserButton userProfileMode="modal">
  <UserButton.MenuItems>
    <UserButton.Action label="Notifications" labelIcon={<BellIcon />} open="notifications" />
    <UserButton.Link label="Docs" labelIcon={<BookIcon />} href="/docs" />
    <UserButton.Action label="manageAccount" />
    <UserButton.Action label="signOut" />
  </UserButton.MenuItems>
  <UserButton.UserProfilePage label="Notifications" url="notifications" labelIcon={<BellIcon />}>
    <NotificationSettings />
  </UserButton.UserProfilePage>
  <UserButton.UserProfilePage label="account" />
</UserButton>;
```

- `UserButton.Action` with `open` opens that profile page in the modal; with `onClick` it runs your handler.
  A bare `label` of `manageAccount` or `signOut` reorders Clerk's own items.
- `UserProfile.Page` / `UserProfile.Link`, `OrganizationProfile.Page` / `OrganizationProfile.Link` and
  `OrganizationSwitcher.OrganizationProfilePage` / `.OrganizationProfileLink` work the same way.
  A bare `label` (`account`, `security`, `billing`, `apiKeys`, or `general`, `members` for organizations)
  reorders Clerk's own pages.

To open the profile modal on one of your pages from app code (for example from an old URL), mount
`<UserProfileModal>` with the same page children. It opens Clerk's modal while mounted and closes it
on unmount:

```tsx
<Show when={openAt()} keyed>
  {(path) => (
    <UserProfileModal __experimental_startPath={path}>
      <AccountPages />
    </UserProfileModal>
  )}
</Show>
```

### Rendering a button somewhere else

`<UserButton __experimental_asProvider>` and `<OrganizationSwitcher __experimental_asProvider>`
render their children instead of themselves, and the component renders where its
`__experimental_Outlet` is, with the provider's props, custom pages and menu items. The Outlet can
add props of its own:

```tsx
<UserButton __experimental_asProvider showName>
  <UserButton.UserProfilePage label="Settings" url="settings" labelIcon={<GearIcon />}>
    <Settings />
  </UserButton.UserProfilePage>
  <header class="toolbar">
    <UserButton.__experimental_Outlet />
  </header>
</UserButton>
```

These are experimental in `@clerk/react` too.

### Email links

`useEmailLink(() => signIn)` returns `startEmailLinkFlow(params)` and `cancelEmailLinkFlow()`, as
`@clerk/react` does. `signIn` is a Core 2 resource, such as `signIn()` from the `/legacy` entry's
`useSignIn()`, not the Core 3 hook's. The flow is cancelled when the component unmounts, or when the
accessor returns another resource. Before 4.3 they were accessors, called as
`startEmailLinkFlow()(params)`. That still works, with a deprecation warning.
