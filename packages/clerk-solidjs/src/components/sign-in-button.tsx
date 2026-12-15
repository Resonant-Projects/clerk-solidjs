import type { SignInProps } from '@clerk/shared/types';
import { omit } from 'solid-js';
import { usePortalRoot } from '../contexts/portal';
import type { SignInButtonProps, WithClerkProp } from '../types';
import { ClerkButton } from '../utils';
import { withClerk } from './with-clerk';

/**
 * Opens sign-in in a modal (`mode="modal"`) or redirects to it. Renders the
 * default button, or your own element passed as its only child. It renders on
 * the server and before Clerk loads; a click before load runs once it has.
 */
export const SignInButton = withClerk(
  (props: WithClerkProp<SignInButtonProps>) => {
    const buttonProps = props as WithClerkProp<SignInButtonProps> & {
      appearance?: SignInProps['appearance'];
    };

    const rest = omit(
      buttonProps,
      'children',
      'onClick',
      'clerk',
      'mode',
      'appearance',
      'fallbackRedirectUrl',
      'forceRedirectUrl',
      'signUpFallbackRedirectUrl',
      'signUpForceRedirectUrl',
      'initialValues',
      'withSignUp',
      'oauthFlow'
    );
    // Modals open in an UNSAFE_PortalProvider's container, if any.
    const getContainer = usePortalRoot();

    const signIn = () => {
      const opts: SignInProps = {
        fallbackRedirectUrl: buttonProps.fallbackRedirectUrl,
        forceRedirectUrl: buttonProps.forceRedirectUrl,
        signUpFallbackRedirectUrl: buttonProps.signUpFallbackRedirectUrl,
        signUpForceRedirectUrl: buttonProps.signUpForceRedirectUrl,
        initialValues: buttonProps.initialValues,
        withSignUp: buttonProps.withSignUp,
        oauthFlow: buttonProps.oauthFlow
      };
      if (buttonProps.mode === 'modal') {
        return buttonProps.clerk().openSignIn({
          ...opts,
          appearance: buttonProps.appearance,
          getContainer
        });
      }
      return buttonProps.clerk().redirectToSignIn({
        ...opts,
        signInFallbackRedirectUrl: buttonProps.fallbackRedirectUrl,
        signInForceRedirectUrl: buttonProps.forceRedirectUrl
      });
    };

    return (
      <ClerkButton
        name="SignInButton"
        defaultText="Sign in"
        attributes={rest}
        onClick={buttonProps.onClick}
        action={signIn}
      >
        {buttonProps.children}
      </ClerkButton>
    );
  },
  { component: 'SignInButton', renderWhileLoading: true }
);
