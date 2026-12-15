import { omit } from 'solid-js';
import type { SignOutButtonProps, WithClerkProp } from '../types';
import { ClerkButton } from '../utils';
import { withClerk } from './with-clerk';

/**
 * Signs the user out. Renders the default button, or your own element passed
 * as its only child. Without `redirectUrl`, Clerk goes to `afterSignOutUrl`.
 */
export const SignOutButton = withClerk(
  (props: WithClerkProp<SignOutButtonProps>) => {
    const rest = omit(
      props,
      'children',
      'onClick',
      'clerk',
      'redirectUrl',
      'sessionId'
    );

    const signOut = () =>
      props.clerk().signOut({
        redirectUrl: props.redirectUrl,
        ...(props.sessionId !== undefined && {
          sessionId: props.sessionId
        })
      });

    return (
      <ClerkButton
        name="SignOutButton"
        defaultText="Sign out"
        attributes={rest}
        onClick={props.onClick}
        action={signOut}
      >
        {props.children}
      </ClerkButton>
    );
  },
  { component: 'SignOutButton', renderWhileLoading: true }
);
