import type { JSX } from '@solidjs/web';
import { createMemo, For, type ParentProps } from 'solid-js';
import { useSessionContext } from '../contexts/session';
import { useAssertWrappedByClerkProvider } from '../hooks/use-assert-wrapped-by-clerk-provider';

/**
 * Renders its children again, from scratch, whenever the active session
 * changes, as `@clerk/react/internal`'s `MultisessionAppSupport` keys them by
 * the session id. State in them starts over for each account.
 */
export const MultisessionAppSupport = (props: ParentProps): JSX.Element => {
  useAssertWrappedByClerkProvider('MultisessionAppSupport');
  const session = useSessionContext();
  const key = createMemo(() => session()?.id ?? 'no-users');
  // Each session key owns one child tree, including its local reactive state.
  return <For each={[key()]}>{() => <>{props.children}</>}</For>;
};
