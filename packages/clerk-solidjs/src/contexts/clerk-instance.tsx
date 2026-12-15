import { LoadedClerk } from '@clerk/shared/types';
import { Accessor, createContext, JSX, useContext } from 'solid-js';

const ClerkInstanceContext = createContext<Accessor<LoadedClerk>>();

const ClerkInstanceContextProvider = (props: {
  clerk: Accessor<LoadedClerk>;
  children: JSX.Element;
}) => {
  return (
    // eslint-disable-next-line solid/reactivity -- ClerkProvider passes one accessor for the provider's lifetime; its value stays reactive.
    <ClerkInstanceContext.Provider value={props.clerk}>
      {props.children}
    </ClerkInstanceContext.Provider>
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

export {
  ClerkInstanceContext,
  ClerkInstanceContextProvider,
  useClerkInstanceContext
};
