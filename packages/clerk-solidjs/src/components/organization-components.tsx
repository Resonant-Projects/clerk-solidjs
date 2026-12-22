import type {
  OrganizationProfileProps,
  OrganizationSwitcherProps,
  Without
} from '@clerk/shared/types';
import { logErrorInDevMode } from '@clerk/shared/utils';
import {
  createComputed,
  createContext,
  createMemo,
  createSignal,
  JSX,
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
  organizationProfileCustomPagesOptions,
  OrganizationProfileLink,
  OrganizationProfilePage,
  otherChildren,
  useBuildWarnings,
  useCustomChildren
} from '../utils/custom-pages';
import {
  ClerkComponentHost as Portal,
  type FallbackProp,
  type OutletContextValue
} from './clerk-component-host';
import { withClerk } from './with-clerk';

type OrganizationProfileExportType = typeof _OrganizationProfile & {
  Page: typeof OrganizationProfilePage;
  Link: typeof OrganizationProfileLink;
};

type OrganizationSwitcherExportType = typeof _OrganizationSwitcher & {
  OrganizationProfilePage: typeof OrganizationProfilePage;
  OrganizationProfileLink: typeof OrganizationProfileLink;
  /**
   * Renders the `<OrganizationSwitcher __experimental_asProvider>` it is
   * inside, with its configuration and custom pages.
   *
   * @experimental This API is experimental and may change at any moment.
   */
  __experimental_Outlet: typeof OrganizationSwitcherOutlet;
};

type OrganizationSwitcherPropsWithoutCustomPages = Without<
  OrganizationSwitcherProps,
  'organizationProfileProps'
> & {
  organizationProfileProps?: Pick<OrganizationProfileProps, 'appearance'>;
  /**
   * Renders the children instead of the switcher, which then renders where
   * `<OrganizationSwitcher.__experimental_Outlet />` is.
   *
   * @experimental This API is experimental and may change at any moment.
   */
  __experimental_asProvider?: boolean;
};

const _OrganizationProfile = withClerk(
  (
    props: WithClerkProp<
      ParentProps<Without<OrganizationProfileProps, 'customPages'>> &
        FallbackProp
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
        organizationProfileCustomPagesOptions,
        portals.handlersFor
      )
    );
    useBuildWarnings(() => pages().warnings);

    return (
      <>
        <Portal
          component="OrganizationProfile"
          fallback={local.fallback}
          mount={local.clerk().mountOrganizationProfile}
          unmount={local.clerk().unmountOrganizationProfile}
          updateProps={
            (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
          }
          props={{ ...clerkProps, customPages: pages().customPages }}
        />
        <portals.CustomElements elements={pages().elements} />
      </>
    );
  },
  { component: 'OrganizationProfile', renderWhileLoading: true }
);

export const OrganizationProfile: OrganizationProfileExportType = Object.assign(
  _OrganizationProfile,
  {
    Page: OrganizationProfilePage,
    Link: OrganizationProfileLink
  }
);

const OrganizationSwitcherContext = createContext<OutletContextValue>();

type OrganizationSwitcherHostProps = WithClerkProp<
  ParentProps<OrganizationSwitcherPropsWithoutCustomPages> & FallbackProp
> & { share: (props: Record<string, unknown>) => void };

/** The switcher itself, inside its Outlet context, as `UserButtonHost`. */
const OrganizationSwitcherHost = (props: OrganizationSwitcherHostProps) => {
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
        ...organizationProfileCustomPagesOptions,
        allowForAnyChildren: !!local.__experimental_asProvider
      },
      portals.handlersFor
    )
  );
  useBuildWarnings(() => pages().warnings);

  const mountProps = () => ({
    ...clerkProps,
    organizationProfileProps: {
      ...clerkProps.organizationProfileProps,
      customPages: pages().customPages
    }
  });
  createComputed(() => local.share(mountProps()));

  return (
    <>
      <Show
        when={local.__experimental_asProvider}
        fallback={
          <Portal
            component="OrganizationSwitcher"
            fallback={local.fallback}
            mount={local.clerk().mountOrganizationSwitcher}
            unmount={local.clerk().unmountOrganizationSwitcher}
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
      <portals.CustomElements elements={pages().elements} />
    </>
  );
};

const _OrganizationSwitcher = withClerk(
  (
    props: WithClerkProp<
      ParentProps<OrganizationSwitcherPropsWithoutCustomPages> & FallbackProp
    >
  ) => {
    const [shared, share] = createSignal<Record<string, unknown>>(
      {},
      { equals: false }
    );
    const isomorphicClerk = () => props.clerk() as unknown as IsomorphicClerk;
    return (
      <OrganizationSwitcherContext.Provider
        value={{
          mount: (node, mountProps) =>
            isomorphicClerk().mountOrganizationSwitcher(node, mountProps),
          unmount: (node) =>
            isomorphicClerk().unmountOrganizationSwitcher(node),
          updateProps: (update) =>
            isomorphicClerk().__internal_updateProps(update),
          props: shared,
          fallback: () => props.fallback,
          asProvider: () => !!props.__experimental_asProvider
        }}
      >
        <OrganizationSwitcherHost {...props} share={share} />
      </OrganizationSwitcherContext.Provider>
    );
  },
  { component: 'OrganizationSwitcher', renderWhileLoading: true }
);

/**
 * Where an `<OrganizationSwitcher __experimental_asProvider>` renders.
 *
 * @experimental This API is experimental and may change at any moment.
 */
export function OrganizationSwitcherOutlet(
  outletProps: Without<OrganizationSwitcherProps, 'organizationProfileProps'>
): JSX.Element {
  const parent = useContext(OrganizationSwitcherContext);
  // Only an asProvider component renders here; any other renders itself.
  const context = () => (parent?.asProvider() ? parent : undefined);
  if (!untrack(context)) {
    logErrorInDevMode(
      '<OrganizationSwitcher.__experimental_Outlet /> renders only inside <OrganizationSwitcher __experimental_asProvider>.'
    );
  }
  return (
    <Show when={context()}>
      {(outlet) => (
        <Portal
          component="OrganizationSwitcher"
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

export const OrganizationSwitcher: OrganizationSwitcherExportType =
  Object.assign(_OrganizationSwitcher, {
    OrganizationProfilePage,
    OrganizationProfileLink,
    __experimental_Outlet: OrganizationSwitcherOutlet
  });
