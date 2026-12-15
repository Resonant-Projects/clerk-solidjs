import type { __experimental_SubscriptionDetailsButtonProps } from '@clerk/shared/types';
import { omit } from 'solid-js';
import type { ButtonAttributes, WithClerkProp } from '../../types';
import { ClerkButton } from '../../utils';
import { withClerk } from '../with-clerk';
import { useBillingGuards } from './use-billing-guards';

export type SubscriptionDetailsButtonProps = ButtonAttributes &
  __experimental_SubscriptionDetailsButtonProps;

/**
 * Opens Clerk's drawer with the user's or organization's subscription.
 * Render it for a signed-in user, and with `for="organization"` only with an
 * active organization.
 */
export const SubscriptionDetailsButton = withClerk(
  (props: WithClerkProp<SubscriptionDetailsButtonProps>) => {
    const rest = omit(
      props,
      'children',
      'onClick',
      'clerk',
      'for',
      'onSubscriptionCancel',
      'subscriptionDetailsProps'
    );
    const guarded = useBillingGuards(
      'SubscriptionDetailsButton',
      () => props.for
    );

    const open = () =>
      props.clerk().__internal_openSubscriptionDetails({
        for: props.for,
        onSubscriptionCancel: props.onSubscriptionCancel,
        ...props.subscriptionDetailsProps
      });

    return (
      <>
        {guarded() && (
          <ClerkButton
            name="SubscriptionDetailsButton"
            defaultText="Subscription details"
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
  { component: 'SubscriptionDetailsButton', renderWhileLoading: true }
);
