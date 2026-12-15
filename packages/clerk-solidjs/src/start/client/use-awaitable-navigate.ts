import type { NavigateOptions } from '@solidjs/router';
import { useIsRouting, useNavigate } from '@solidjs/router';
import { createEffect, onCleanup, untrack } from 'solid-js';

/**
 * `navigate()` that resolves once the router has finished the navigation,
 * including loading the new route, as Clerk's `routerPush` and
 * `routerReplace` expect. It resolves at once when nothing navigated, such as
 * a link to the current location.
 */
export const useAwaitableNavigate = () => {
  const navigate = useNavigate();
  const isRouting = useIsRouting();
  let disposed = false;
  let pending: Array<() => void> = [];

  const settle = () => {
    const settled = pending;
    pending = [];
    settled.forEach((resolve) => resolve());
  };
  createEffect(isRouting, (routing) => {
    if (!routing) settle();
  });
  // Never leave a caller waiting on a router that is gone.
  onCleanup(() => {
    disposed = true;
    settle();
  });

  return (to: string, options?: Partial<NavigateOptions>) =>
    new Promise<void>((resolve) => {
      navigate(to, options);
      // Router 2 stages navigation writes. Read its pending state after
      // Solid applies the write, including when the target was a no-op.
      queueMicrotask(() => {
        if (!disposed && untrack(isRouting)) {
          pending.push(resolve);
        } else {
          resolve();
        }
      });
    });
};
