import type { LoadedClerk } from '@clerk/shared/types';
import type { JSX } from '@solidjs/web';
import type { Accessor } from 'solid-js';
import { createContext, useContext } from 'solid-js';

const ClerkInstanceContext = createContext<Accessor<LoadedClerk> | null>(null);

const ClerkInstanceContextProvider = (props: {
  clerk: Accessor<LoadedClerk>;
  children: JSX.Element;
}) => {
  return (
    // eslint-disable-next-line solid/reactivity -- ClerkProvider passes one accessor for the provider's lifetime; its value stays reactive.
    <ClerkInstanceContext value={props.clerk}>{props.children}</ClerkInstanceContext>
  );
};

function useClerkInstanceContext() {
  const ctx = useContext(ClerkInstanceContext);

  if (!ctx) {
    throw new Error(
      `ClerkInstanceProvider can only be used within the <ClerkProvider /> component. Learn more: https://clerk.com/docs/components/clerk-provider`
    );
  }

  return ctx;
}

export { ClerkInstanceContext, ClerkInstanceContextProvider, useClerkInstanceContext };
