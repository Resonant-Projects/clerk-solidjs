import type { SignUpProps } from '@clerk/shared/types';
import { omit } from 'solid-js';
import { usePortalRoot } from '../contexts/portal';
import type { SignUpButtonProps, WithClerkProp } from '../types';
import { ClerkButton } from '../utils';
import { withClerk } from './with-clerk';

/**
 * Opens sign-up in a modal (`mode="modal"`) or redirects to it. Renders the
 * default button, or your own element passed as its only child. It renders on
 * the server and before Clerk loads; a click before load runs once it has.
 */
export const SignUpButton = withClerk(
  (props: WithClerkProp<SignUpButtonProps>) => {
    const buttonProps = props as WithClerkProp<SignUpButtonProps> & {
      appearance?: SignUpProps['appearance'];
    };

    const rest = omit(
      buttonProps,
      'children',
      'onClick',
      'clerk',
      'mode',
      'appearance',
      'unsafeMetadata',
      'fallbackRedirectUrl',
      'forceRedirectUrl',
      'signInFallbackRedirectUrl',
      'signInForceRedirectUrl',
      'initialValues',
      'oauthFlow'
    );
    // Modals open in an UNSAFE_PortalProvider's container, if any.
    const getContainer = usePortalRoot();

    const signUp = () => {
      const opts: SignUpProps = {
        fallbackRedirectUrl: buttonProps.fallbackRedirectUrl,
        forceRedirectUrl: buttonProps.forceRedirectUrl,
        signInFallbackRedirectUrl: buttonProps.signInFallbackRedirectUrl,
        signInForceRedirectUrl: buttonProps.signInForceRedirectUrl,
        initialValues: buttonProps.initialValues,
        oauthFlow: buttonProps.oauthFlow
      };
      if (buttonProps.mode === 'modal') {
        return buttonProps.clerk().openSignUp({
          ...opts,
          appearance: buttonProps.appearance,
          unsafeMetadata: buttonProps.unsafeMetadata,
          getContainer
        });
      }
      return buttonProps.clerk().redirectToSignUp({
        ...opts,
        signUpFallbackRedirectUrl: buttonProps.fallbackRedirectUrl,
        signUpForceRedirectUrl: buttonProps.forceRedirectUrl
      });
    };

    return (
      <ClerkButton
        name="SignUpButton"
        defaultText="Sign up"
        attributes={rest}
        onClick={buttonProps.onClick}
        action={signUp}
      >
        {buttonProps.children}
      </ClerkButton>
    );
  },
  { component: 'SignUpButton', renderWhileLoading: true }
);
