import { SessionResource } from '@clerk/shared/types';
import { Accessor } from 'solid-js';
import { createContextProviderAndHook } from '../utils/create-context-provider-and-hook';

export const [SessionContextProvider, useSessionContext] =
  createContextProviderAndHook(
    'SessionProvider',
    (props: { session: Accessor<SessionResource | null | undefined> }) => {
      // eslint-disable-next-line solid/reactivity -- ClerkProvider passes one accessor for the provider's lifetime; its value stays reactive.
      return props.session;
    }
  );
