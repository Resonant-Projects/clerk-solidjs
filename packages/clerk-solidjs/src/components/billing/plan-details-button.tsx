import type {
  __experimental_PlanDetailsButtonProps,
  __internal_PlanDetailsProps
} from '@clerk/shared/types';
import { omit } from 'solid-js';
import type { ButtonAttributes, WithClerkProp } from '../../types';
import { ClerkButton } from '../../utils';
import { withClerk } from '../with-clerk';

export type PlanDetailsButtonProps = ButtonAttributes &
  __experimental_PlanDetailsButtonProps;

/** Opens Clerk's drawer with a plan's details, signed in or not. */
export const PlanDetailsButton = withClerk(
  (props: WithClerkProp<PlanDetailsButtonProps>) => {
    const rest = omit(
      props,
      'children',
      'onClick',
      'clerk',
      'plan',
      'planId',
      'initialPlanPeriod',
      'planDetailsProps'
    );

    const open = () =>
      props.clerk().__internal_openPlanDetails({
        plan: props.plan,
        planId: props.planId,
        initialPlanPeriod: props.initialPlanPeriod,
        ...props.planDetailsProps
      } as __internal_PlanDetailsProps);

    return (
      <ClerkButton
        name="PlanDetailsButton"
        defaultText="Plan details"
        attributes={rest}
        onClick={props.onClick}
        action={open}
      >
        {props.children}
      </ClerkButton>
    );
  },
  { component: 'PlanDetailsButton', renderWhileLoading: true }
);
