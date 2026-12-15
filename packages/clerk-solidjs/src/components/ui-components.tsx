import type {
  APIKeysProps,
  CreateOrganizationProps,
  GoogleOneTapProps,
  OAuthConsentProps,
  OAuthDeviceVerificationProps,
  OrganizationListProps,
  PricingTableProps,
  SignInProps,
  SignUpProps,
  TaskChooseOrganizationProps,
  TaskResetPasswordProps,
  TaskSetupMFAProps,
  UserAvatarProps,
  WaitlistProps
} from '@clerk/shared/types';
import { omit } from 'solid-js';
import { IsomorphicClerk } from '../isomorphic-clerk';
import type { WithClerkProp } from '../types';
import { withClerk } from './with-clerk';

import {
  ClerkComponentHost as Portal,
  type FallbackProp
} from './clerk-component-host';
export {
  OrganizationProfile,
  OrganizationSwitcher,
  OrganizationSwitcherOutlet
} from './organization-components';
export {
  UserButton,
  UserButtonOutlet,
  UserProfile,
  UserProfileModal
} from './user-components';

export const SignIn = withClerk(
  (props: WithClerkProp<SignInProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="SignIn"
        fallback={props.fallback}
        mount={props.clerk().mountSignIn}
        unmount={props.clerk().unmountSignIn}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'SignIn', renderWhileLoading: true }
);

export const Waitlist = withClerk(
  (props: WithClerkProp<WaitlistProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="Waitlist"
        fallback={props.fallback}
        mount={props.clerk().mountWaitlist}
        unmount={props.clerk().unmountWaitlist}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'Waitlist', renderWhileLoading: true }
);

export const SignUp = withClerk(
  (props: WithClerkProp<SignUpProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="SignUp"
        fallback={props.fallback}
        mount={props.clerk().mountSignUp}
        unmount={props.clerk().unmountSignUp}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'SignUp', renderWhileLoading: true }
);

export const CreateOrganization = withClerk(
  (props: WithClerkProp<CreateOrganizationProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="CreateOrganization"
        fallback={props.fallback}
        mount={props.clerk().mountCreateOrganization}
        unmount={props.clerk().unmountCreateOrganization}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'CreateOrganization', renderWhileLoading: true }
);

export const OrganizationList = withClerk(
  (props: WithClerkProp<OrganizationListProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="OrganizationList"
        fallback={props.fallback}
        mount={props.clerk().mountOrganizationList}
        unmount={props.clerk().unmountOrganizationList}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'OrganizationList', renderWhileLoading: true }
);

/** Clerk's profile modal is open; `cl-` classes are Clerk's stable appearance hooks. */
export const GoogleOneTap = withClerk(
  (props: WithClerkProp<GoogleOneTapProps>) => {
    const rest = omit(props, 'clerk');
    return (
      <Portal
        component="GoogleOneTap"
        open={props.clerk().openGoogleOneTap}
        close={props.clerk().closeGoogleOneTap}
        props={rest}
      />
    );
  },
  // Opening before clerk-js loads queues in IsomorphicClerk.
  { component: 'GoogleOneTap', renderWhileLoading: true }
);

/**
 * Clerk's choose-organization session task. A session with this task counts
 * as signed out until the user finishes it here.
 */
export const TaskChooseOrganization = withClerk(
  (props: WithClerkProp<TaskChooseOrganizationProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="TaskChooseOrganization"
        fallback={props.fallback}
        mount={props.clerk().mountTaskChooseOrganization}
        unmount={props.clerk().unmountTaskChooseOrganization}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'TaskChooseOrganization', renderWhileLoading: true }
);

/** Clerk's reset-password session task. */
export const TaskResetPassword = withClerk(
  (props: WithClerkProp<TaskResetPasswordProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="TaskResetPassword"
        fallback={props.fallback}
        mount={props.clerk().mountTaskResetPassword}
        unmount={props.clerk().unmountTaskResetPassword}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'TaskResetPassword', renderWhileLoading: true }
);

/** Clerk's set-up-MFA session task. */
export const TaskSetupMFA = withClerk(
  (props: WithClerkProp<TaskSetupMFAProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="TaskSetupMFA"
        fallback={props.fallback}
        mount={props.clerk().mountTaskSetupMFA}
        unmount={props.clerk().unmountTaskSetupMFA}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'TaskSetupMFA', renderWhileLoading: true }
);

/** Clerk's pricing table for your plans. The fallback shows until it has fetched the plans. */
export const PricingTable = withClerk(
  (props: WithClerkProp<PricingTableProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="PricingTable"
        fallback={props.fallback}
        mount={props.clerk().mountPricingTable}
        unmount={props.clerk().unmountPricingTable}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        // Clerk marks the table ready once it has fetched the plans.
        readySelector='[data-component-status="ready"]'
        props={rest}
      />
    );
  },
  { component: 'PricingTable', renderWhileLoading: true }
);

/** Lists and manages the user's or organization's API keys. */
export const APIKeys = withClerk(
  (props: WithClerkProp<APIKeysProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="ApiKeys"
        fallback={props.fallback}
        mount={props.clerk().mountAPIKeys}
        unmount={props.clerk().unmountAPIKeys}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'ApiKeys', renderWhileLoading: true }
);

/** The signed-in user's avatar. */
export const UserAvatar = withClerk(
  (props: WithClerkProp<UserAvatarProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="UserAvatar"
        fallback={props.fallback}
        mount={props.clerk().mountUserAvatar}
        unmount={props.clerk().unmountUserAvatar}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'UserAvatar', renderWhileLoading: true }
);

/** The consent screen an OAuth application shows the signed-in user. */
export const OAuthConsent = withClerk(
  (props: WithClerkProp<OAuthConsentProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="OAuthConsent"
        fallback={props.fallback}
        mount={props.clerk().__internal_mountOAuthConsent}
        unmount={props.clerk().__internal_unmountOAuthConsent}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'OAuthConsent', renderWhileLoading: true }
);

/** The flow a signed-in user authorizes a device or app with. */
export const OAuthDeviceVerification = withClerk(
  (props: WithClerkProp<OAuthDeviceVerificationProps & FallbackProp>) => {
    const rest = omit(props, 'clerk', 'fallback');
    return (
      <Portal
        component="OAuthDeviceVerification"
        fallback={props.fallback}
        mount={props.clerk().__internal_mountOAuthDeviceVerification}
        unmount={props.clerk().__internal_unmountOAuthDeviceVerification}
        updateProps={
          (props.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'OAuthDeviceVerification', renderWhileLoading: true }
);
