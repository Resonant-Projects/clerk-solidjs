import type {
  UserButtonProps,
  UserProfileModalProps,
  UserProfileProps,
  Without
} from '@clerk/shared/types';
import { logErrorInDevMode } from '@clerk/shared/utils';
import {
  createComputed,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  JSX,
  on,
  ParentProps,
  Show,
  splitProps,
  untrack,
  useContext
} from 'solid-js';
import { IsomorphicClerk } from '../isomorphic-clerk';
import type { WithClerkProp } from '../types';
import { createCustomElementPortals } from '../utils/custom-element-portals';
import {
  buildCustomPages,
  buildUserButtonMenuItems,
  MenuAction,
  MenuItems,
  MenuLink,
  otherChildren,
  useBuildWarnings,
  useCustomChildren,
  userButtonCustomPagesOptions,
  userProfileCustomPagesOptions,
  UserProfileLink,
  UserProfilePage
} from '../utils/custom-pages';
import {
  ClerkComponentHost as Portal,
  type FallbackProp,
  type OutletContextValue
} from './clerk-component-host';
import { withClerk } from './with-clerk';

type UserProfileExportType = typeof _UserProfile & {
  Page: typeof UserProfilePage;
  Link: typeof UserProfileLink;
};

type UserProfileModalExportType = typeof _UserProfileModal & {
  Page: typeof UserProfilePage;
  Link: typeof UserProfileLink;
};

type UserButtonExportType = typeof _UserButton & {
  UserProfilePage: typeof UserProfilePage;
  UserProfileLink: typeof UserProfileLink;
  MenuItems: typeof MenuItems;
  Action: typeof MenuAction;
  Link: typeof MenuLink;
  /**
   * Renders the `<UserButton __experimental_asProvider>` it is inside, with
   * its configuration and custom pages, wherever the app puts it.
   *
   * @experimental This API is experimental and may change at any moment.
   */
  __experimental_Outlet: typeof UserButtonOutlet;
};

type UserButtonPropsWithoutCustomPages = Without<
  UserButtonProps,
  'userProfileProps'
> & {
  userProfileProps?: Pick<
    UserProfileProps,
    'additionalOAuthScopes' | 'appearance'
  >;
  /**
   * Renders the children instead of the button, which then renders where
   * `<UserButton.__experimental_Outlet />` is.
   *
   * @experimental This API is experimental and may change at any moment.
   */
  __experimental_asProvider?: boolean;
};

const _UserProfile = withClerk(
  (
    props: WithClerkProp<
      ParentProps<Without<UserProfileProps, 'customPages'>> & FallbackProp
    >
  ) => {
    const [local, clerkProps] = splitProps(props, [
      'clerk',
      'children',
      'fallback'
    ]);
    const portals = createCustomElementPortals();
    const entries = useCustomChildren(() => local.children);
    const pages = createMemo(() =>
      buildCustomPages(
        entries(),
        userProfileCustomPagesOptions,
        portals.handlersFor
      )
    );
    useBuildWarnings(() => pages().warnings);

    return (
      <>
        <Portal
          component="UserProfile"
          fallback={local.fallback}
          mount={local.clerk().mountUserProfile}
          unmount={local.clerk().unmountUserProfile}
          updateProps={
            (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
          }
          props={{ ...clerkProps, customPages: pages().customPages }}
        />
        <portals.CustomElements elements={pages().elements} />
      </>
    );
  },
  { component: 'UserProfile', renderWhileLoading: true }
);

export const UserProfile: UserProfileExportType = Object.assign(_UserProfile, {
  Page: UserProfilePage,
  Link: UserProfileLink
});

const UserButtonContext = createContext<OutletContextValue>();

type UserButtonHostProps = WithClerkProp<
  ParentProps<UserButtonPropsWithoutCustomPages> & FallbackProp
> & { share: (props: Record<string, unknown>) => void };

/**
 * The button itself, inside its Outlet context, so an Outlet among the
 * children (resolved here) finds the context.
 */
const UserButtonHost = (props: UserButtonHostProps) => {
  const [local, clerkProps] = splitProps(props, [
    'clerk',
    'children',
    'fallback',
    'share',
    '__experimental_asProvider'
  ]);
  const portals = createCustomElementPortals();
  const entries = useCustomChildren(() => local.children);
  const pages = createMemo(() =>
    buildCustomPages(
      entries(),
      {
        ...userButtonCustomPagesOptions,
        allowForAnyChildren: !!local.__experimental_asProvider
      },
      portals.handlersFor
    )
  );
  const menu = createMemo(() =>
    buildUserButtonMenuItems(entries(), portals.handlersFor)
  );
  useBuildWarnings(() => [...pages().warnings, ...menu().warnings]);

  const mountProps = () => ({
    ...clerkProps,
    userProfileProps: {
      ...clerkProps.userProfileProps,
      customPages: pages().customPages
    },
    customMenuItems: menu().customMenuItems
  });
  // A signal, not the memos, is what an Outlet reads: it may be created
  // while the children above are still resolving.
  createComputed(() => local.share(mountProps()));

  return (
    <>
      <Show
        when={local.__experimental_asProvider}
        fallback={
          <Portal
            component="UserButton"
            fallback={local.fallback}
            mount={local.clerk().mountUserButton}
            unmount={local.clerk().unmountUserButton}
            updateProps={
              (local.clerk() as unknown as IsomorphicClerk)
                .__internal_updateProps
            }
            props={mountProps()}
          />
        }
      >
        {otherChildren(entries())}
      </Show>
      <portals.CustomElements
        elements={[...pages().elements, ...menu().elements]}
      />
    </>
  );
};

const _UserButton = withClerk(
  (
    props: WithClerkProp<
      ParentProps<UserButtonPropsWithoutCustomPages> & FallbackProp
    >
  ) => {
    const [shared, share] = createSignal<Record<string, unknown>>(
      {},
      { equals: false }
    );
    const isomorphicClerk = () => props.clerk() as unknown as IsomorphicClerk;
    return (
      <UserButtonContext.Provider
        value={{
          mount: (node, mountProps) =>
            isomorphicClerk().mountUserButton(node, mountProps),
          unmount: (node) => isomorphicClerk().unmountUserButton(node),
          updateProps: (update) =>
            isomorphicClerk().__internal_updateProps(update),
          props: shared,
          fallback: () => props.fallback,
          asProvider: () => !!props.__experimental_asProvider
        }}
      >
        <UserButtonHost {...props} share={share} />
      </UserButtonContext.Provider>
    );
  },
  { component: 'UserButton', renderWhileLoading: true }
);

/**
 * Where a `<UserButton __experimental_asProvider>` renders: with its props
 * and custom pages, plus the props passed here.
 *
 * @experimental This API is experimental and may change at any moment.
 */
export function UserButtonOutlet(
  outletProps: Without<UserButtonProps, 'userProfileProps'>
): JSX.Element {
  const parent = useContext(UserButtonContext);
  // Only an asProvider component renders here; any other renders itself.
  const context = () => (parent?.asProvider() ? parent : undefined);
  if (!untrack(context)) {
    logErrorInDevMode(
      '<UserButton.__experimental_Outlet /> renders only inside <UserButton __experimental_asProvider>.'
    );
  }
  return (
    <Show when={context()}>
      {(outlet) => (
        <Portal
          component="UserButton"
          fallback={outlet().fallback()}
          mount={outlet().mount}
          unmount={outlet().unmount}
          updateProps={outlet().updateProps}
          props={{ ...outlet().props(), ...outletProps }}
        />
      )}
    </Show>
  );
}

export const UserButton: UserButtonExportType = Object.assign(_UserButton, {
  UserProfilePage,
  UserProfileLink,
  MenuItems,
  Action: MenuAction,
  Link: MenuLink,
  __experimental_Outlet: UserButtonOutlet
});

/** Clerk's profile modal is open; `cl-` classes are Clerk's stable appearance hooks. */
const isUserProfileModalOpen = () =>
  typeof document !== 'undefined' &&
  document.querySelector('.cl-modalContent .cl-userProfile-root') !== null;

const _UserProfileModal = withClerk(
  (
    props: WithClerkProp<
      ParentProps<Without<UserProfileModalProps, 'customPages'>>
    >
  ) => {
    const [local, clerkProps] = splitProps(props, ['clerk', 'children']);
    const [, updateProps] = splitProps(clerkProps, [
      '__experimental_startPath'
    ]);
    const portals = createCustomElementPortals();
    const entries = useCustomChildren(() => local.children);
    const pages = createMemo(() =>
      buildCustomPages(
        entries(),
        userProfileCustomPagesOptions,
        portals.handlersFor
      )
    );
    useBuildWarnings(() => pages().warnings);

    // Clerk reads customPages when the modal opens. While it stays open, calling openUserProfile again updates its
    // pages in place and keeps the user on their current page, as long as no start path is passed. Skip the update
    // once the modal is closed, or it would reopen. Clerk reports no open state, so a mounted custom element or
    // Clerk's profile modal in the DOM (when no custom element is showing) counts as open.
    createEffect(
      on(
        () => pages().customPages,
        (customPages) => {
          if (!untrack(portals.hasMountedNode) && !isUserProfileModalOpen())
            return;
          local.clerk().openUserProfile({ ...updateProps, customPages });
        },
        { defer: true }
      )
    );

    return (
      <>
        <Portal
          component="UserProfileModal"
          open={local.clerk().openUserProfile}
          close={local.clerk().closeUserProfile}
          props={{ ...clerkProps, customPages: pages().customPages }}
        />
        <portals.CustomElements elements={pages().elements} />
      </>
    );
  },
  'UserProfileModal'
);

/**
 * Opens Clerk's user profile modal while mounted and closes it on unmount.
 * Takes the same `UserProfile.Page` / `UserProfile.Link` children as
 * `<UserProfile />`, so an app can open the modal on one of its own pages,
 * for example with `__experimental_startPath="/notifications"`. Page changes
 * reach the open modal without moving the user; remount the component to open
 * the modal again after the user closed it.
 */
export const UserProfileModal: UserProfileModalExportType = Object.assign(
  _UserProfileModal,
  {
    Page: UserProfilePage,
    Link: UserProfileLink
  }
);
