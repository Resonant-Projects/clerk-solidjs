import type { JSX } from '@solidjs/web';
import {
  getHydrationWriter,
  getRequestEvent,
  isServer,
  takeHydrationValue
} from '@solidjs/web';
import { createMemo, createUniqueId, omit } from 'solid-js';
import { ClerkProvider as SolidClerkProvider } from '../../contexts/clerk';
import type { ClerkState, SolidStartClerkProviderProps } from './types';
import { useAwaitableNavigate } from './use-awaitable-navigate';
import { mergeWithPublicEnvs, pickFromClerkInitState } from './utils';

const CLERK_HYDRATION_KEY = '@resonant-projects/clerk-solidjs:initial-state';

type PublicOptions = Omit<
  ReturnType<typeof pickFromClerkInitState>,
  'clerkSsrState'
>;

let browserPublicOptions: PublicOptions | undefined;

const SDK_METADATA = {
  name: `${PACKAGE_NAME}/start`,
  version: PACKAGE_VERSION,
  environment: process.env.NODE_ENV
};

/** Reads the request state for SSR and hydrates the same state in the browser. */
const readClerkInitState = (): ClerkState | undefined => {
  const key = `${CLERK_HYDRATION_KEY}:${createUniqueId()}`;
  if (isServer) {
    const state = getRequestEvent()?.locals.clerkInitialState as
      ClerkState | undefined;
    if (state) {
      // Clerk auth objects have methods. Keep the same JSON data sent by
      // the v4 provider so Solid's serializer never receives a function.
      getHydrationWriter()?.write(key, JSON.parse(JSON.stringify(state)));
    }
    return state;
  }
  const entry = takeHydrationValue<ClerkState>(key);
  return entry?.status === 'resolved' ? entry.value : undefined;
};

export function ClerkProvider(
  props: SolidStartClerkProviderProps
): JSX.Element {
  const providerProps = omit(props, 'children');
  const awaitableNavigate = useAwaitableNavigate();

  const clerkInitState = readClerkInitState();

  const { clerkSsrState, ...initStateProps } = pickFromClerkInitState(
    clerkInitState?.__internal_clerk_state
  );
  // A provider can remount after Solid consumes the hydration entry.
  // Keep the page's configuration without replaying its initial auth state.
  if (!isServer && clerkInitState) browserPublicOptions = initStateProps;
  const envAndInitStateProps = mergeWithPublicEnvs(
    isServer ? initStateProps : (browserPublicOptions ?? initStateProps)
  );

  const mergedProps = createMemo(() => ({
    ...envAndInitStateProps,
    ...providerProps,
    // Merged field by field, so `telemetry={{ debug: true }}` keeps an env
    // opt-out (`disabled: true`).
    telemetry:
      providerProps.telemetry === false
        ? false
        : { ...envAndInitStateProps.telemetry, ...providerProps.telemetry }
  }));

  return (
    <SolidClerkProvider
      initialState={clerkSsrState}
      sdkMetadata={SDK_METADATA}
      routerPush={(to: string) =>
        awaitableNavigate(to, {
          replace: false
        })
      }
      routerReplace={(to: string) =>
        awaitableNavigate(to, {
          replace: true
        })
      }
      {...mergedProps()}
    >
      {props.children}
    </SolidClerkProvider>
  );
}
