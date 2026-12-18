import type {
  __experimental_CheckoutOptions,
  CheckoutSignalValue
} from '@clerk/shared/types';
import type { JSX } from '@solidjs/web';
import {
  Accessor,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  omit,
  untrack,
  useContext
} from 'solid-js';
import { useClerkLoadState } from '../../contexts/clerk-status';
import { useIsomorphicClerkContext } from '../../contexts/isomorphic-clerk';
import { useOrganizationContext } from '../../contexts/organization';
import { useAssertWrappedByClerkProvider } from '../use-assert-wrapped-by-clerk-provider';
import { liveView } from '../use-clerk-signal';
import { useUser } from '../use-user';

export type UseCheckoutOptions = __experimental_CheckoutOptions;

const CheckoutContext = createContext<Accessor<UseCheckoutOptions> | null>(
  null
);

/** Supplies `useCheckout()`'s options to the components inside it. */
export const CheckoutProvider = (
  props: UseCheckoutOptions & { children?: JSX.Element }
): JSX.Element => {
  const options = omit(props, 'children');
  return (
    <CheckoutContext value={() => ({ ...options })}>
      {props.children}
    </CheckoutContext>
  );
};

/**
 * A checkout for a plan, from clerk-js's checkout signal, as
 * `@clerk/shared`'s `useCheckout`: `{ checkout, errors, fetchStatus }`.
 * `checkout.start()`, `confirm()` and `finalize()` wait for Clerk to load.
 * Pass the options as an accessor, or set them with `<CheckoutProvider>`.
 * The checkout follows the options, the user and the active organization.
 *
 * Render it for a signed-in user, and with `for: 'organization'` only with
 * an active organization; otherwise it throws to the nearest `<Errored>` boundary.
 */
export const useCheckout = (
  options?: Accessor<UseCheckoutOptions>
): CheckoutSignalValue => {
  useAssertWrappedByClerkProvider('useCheckout');

  const contextOptions = useContext(CheckoutContext);
  const current = (): UseCheckoutOptions =>
    options?.() ?? contextOptions?.() ?? ({} as UseCheckoutOptions);

  const clerk = useIsomorphicClerkContext();
  const { loaded } = useClerkLoadState();
  const { isLoaded, user } = useUser();
  const organization = useOrganizationContext();

  // Kept current, so a later sign-out or org switch reaches an `<Errored>` boundary.
  const guard = createMemo(() => {
    if (!isLoaded()) return;
    if (user() === null) {
      throw new Error(
        'Clerk: Ensure that `useCheckout` is inside a component wrapped with `<Show when="signed-in" />`.'
      );
    }
    if (current().for === 'organization' && organization() === null) {
      throw new Error(
        'Clerk: Ensure your flow checks for an active organization. Retrieve `orgId` from `useAuth()` and confirm it is defined.'
      );
    }
  });

  const instance = untrack(clerk);
  const read = (): CheckoutSignalValue => {
    const {
      for: payer,
      planId,
      planPeriod,
      seatsQuantity,
      priceId
    } = untrack(current);
    return instance.__experimental_checkout({
      planId,
      planPeriod,
      for: payer,
      seatsQuantity,
      priceId
    });
  };

  const [value, setValue] = createSignal(read(), { equals: false });
  createEffect(guard, () => {});

  // A new checkout when the options, the user or the organization change.
  const key = createMemo(() =>
    JSON.stringify([current(), user()?.id, organization()?.id])
  );

  createEffect(
    () => [loaded(), key()] as const,
    ([isLoaded]) => {
      setValue(() => read());
      if (!isLoaded) return;
      const dispose = instance.__internal_state.__internal_effect(() => {
        const next = read();
        setValue(() => next);
      });
      return dispose;
    }
  );

  return {
    // eslint-disable-next-line solid/reactivity -- liveView reads lazily, in the reader's scope.
    checkout: liveView(() => value().checkout),
    // eslint-disable-next-line solid/reactivity -- liveView reads lazily, in the reader's scope.
    errors: liveView(() => value().errors),
    get fetchStatus() {
      guard();
      return value().fetchStatus;
    }
  };
};
