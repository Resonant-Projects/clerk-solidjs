import { useContext } from 'solid-js';
import { ClerkInstanceContext } from '../contexts/clerk-instance';

export function useAssertWrappedByClerkProvider(displayName: string): void {
  const ctx = useContext(ClerkInstanceContext);

  if (!ctx) {
    throw new Error(
      `${displayName} can only be used within the <ClerkProvider /> component. Learn more: https://clerk.com/docs/components/clerk-provider`
    );
  }
}
