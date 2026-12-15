import { UserResource } from '@clerk/shared/types';
import { Accessor } from 'solid-js';
import { createContextProviderAndHook } from '../utils/create-context-provider-and-hook';

export const [UserContextProvider, useUserContext] =
  createContextProviderAndHook(
    'UserProvider',
    (props: { user: Accessor<UserResource | null | undefined> }) => {
      // eslint-disable-next-line solid/reactivity -- ClerkProvider passes one accessor for the provider's lifetime; its value stays reactive.
      return props.user;
    }
  );
