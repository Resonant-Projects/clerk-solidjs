import { omit } from 'solid-js';
import type { SignInWithMetamaskButtonProps, WithClerkProp } from '../types';
import { ClerkButton } from '../utils';
import { withClerk } from './with-clerk';

/**
 * Signs in with MetaMask. Renders the default button, or your own element
 * passed as its only child.
 */
export const SignInWithMetamaskButton = withClerk(
  (props: WithClerkProp<SignInWithMetamaskButtonProps>) => {
    const rest = omit(
      props,
      'children',
      'onClick',
      'clerk',
      'redirectUrl',
      'mode'
    );

    const authenticate = () =>
      props.clerk().authenticateWithMetamask({
        redirectUrl: props.redirectUrl || undefined
      });

    return (
      <ClerkButton
        name="SignInWithMetamaskButton"
        defaultText="Sign in with Metamask"
        attributes={rest}
        onClick={props.onClick}
        action={authenticate}
      >
        {props.children}
      </ClerkButton>
    );
  },
  { component: 'SignInWithMetamask', renderWhileLoading: true }
);
