import type { __experimental_CheckoutButtonProps } from '@clerk/shared/types';
import { omit } from 'solid-js';
import type { ButtonAttributes, WithClerkProp } from '../../types';
import { ClerkButton } from '../../utils';
import { withClerk } from '../with-clerk';
import { useBillingGuards } from './use-billing-guards';

export type CheckoutButtonProps = ButtonAttributes &
  __experimental_CheckoutButtonProps;

/**
 * Opens Clerk's checkout drawer for a plan. Render it for a signed-in user,
 * and with `for="organization"` only with an active organization.
 */
export const CheckoutButton = withClerk(
  (props: WithClerkProp<CheckoutButtonProps>) => {
    const rest = omit(
      props,
      'children',
      'onClick',
      'clerk',
      'planId',
      'planPeriod',
      'seatsQuantity',
      'priceId',
      'for',
      'onSubscriptionComplete',
      'newSubscriptionRedirectUrl',
      'checkoutProps'
    );
    const guarded = useBillingGuards('CheckoutButton', () => props.for);

    const open = () =>
      props.clerk().__internal_openCheckout({
        planId: props.planId,
        planPeriod: props.planPeriod,
        seatsQuantity: props.seatsQuantity,
        priceId: props.priceId,
        for: props.for,
        onSubscriptionComplete: props.onSubscriptionComplete,
        newSubscriptionRedirectUrl: props.newSubscriptionRedirectUrl,
        ...props.checkoutProps
      });

    return (
      <>
        {guarded() && (
          <ClerkButton
            name="CheckoutButton"
            defaultText="Checkout"
            attributes={rest}
            onClick={props.onClick}
            action={open}
          >
            {props.children}
          </ClerkButton>
        )}
      </>
    );
  },
  { component: 'CheckoutButton', renderWhileLoading: true }
);
