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
import { splitProps } from 'solid-js';
import { IsomorphicClerk } from '../isomorphic-clerk';
import type { WithClerkProp } from '../types';
import {
  ClerkComponentHost as Portal,
  type FallbackProp
} from './clerk-component-host';
import { withClerk } from './with-clerk';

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
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="SignIn"
        fallback={local.fallback}
        mount={local.clerk().mountSignIn}
        unmount={local.clerk().unmountSignIn}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'SignIn', renderWhileLoading: true }
);

export const Waitlist = withClerk(
  (props: WithClerkProp<WaitlistProps & FallbackProp>) => {
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="Waitlist"
        fallback={local.fallback}
        mount={local.clerk().mountWaitlist}
        unmount={local.clerk().unmountWaitlist}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'Waitlist', renderWhileLoading: true }
);

export const SignUp = withClerk(
  (props: WithClerkProp<SignUpProps & FallbackProp>) => {
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="SignUp"
        fallback={local.fallback}
        mount={local.clerk().mountSignUp}
        unmount={local.clerk().unmountSignUp}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'SignUp', renderWhileLoading: true }
);

export const CreateOrganization = withClerk(
  (props: WithClerkProp<CreateOrganizationProps & FallbackProp>) => {
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="CreateOrganization"
        fallback={local.fallback}
        mount={local.clerk().mountCreateOrganization}
        unmount={local.clerk().unmountCreateOrganization}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'CreateOrganization', renderWhileLoading: true }
);

export const OrganizationList = withClerk(
  (props: WithClerkProp<OrganizationListProps & FallbackProp>) => {
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="OrganizationList"
        fallback={local.fallback}
        mount={local.clerk().mountOrganizationList}
        unmount={local.clerk().unmountOrganizationList}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'OrganizationList', renderWhileLoading: true }
);

export const GoogleOneTap = withClerk(
  (props: WithClerkProp<GoogleOneTapProps>) => {
    const [local, rest] = splitProps(props, ['clerk']);
    return (
      <Portal
        component="GoogleOneTap"
        open={local.clerk().openGoogleOneTap}
        close={local.clerk().closeGoogleOneTap}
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
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="TaskChooseOrganization"
        fallback={local.fallback}
        mount={local.clerk().mountTaskChooseOrganization}
        unmount={local.clerk().unmountTaskChooseOrganization}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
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
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="TaskResetPassword"
        fallback={local.fallback}
        mount={local.clerk().mountTaskResetPassword}
        unmount={local.clerk().unmountTaskResetPassword}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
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
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="TaskSetupMFA"
        fallback={local.fallback}
        mount={local.clerk().mountTaskSetupMFA}
        unmount={local.clerk().unmountTaskSetupMFA}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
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
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="PricingTable"
        fallback={local.fallback}
        mount={local.clerk().mountPricingTable}
        unmount={local.clerk().unmountPricingTable}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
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
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="ApiKeys"
        fallback={local.fallback}
        mount={local.clerk().mountAPIKeys}
        unmount={local.clerk().unmountAPIKeys}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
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
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="UserAvatar"
        fallback={local.fallback}
        mount={local.clerk().mountUserAvatar}
        unmount={local.clerk().unmountUserAvatar}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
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
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="OAuthConsent"
        fallback={local.fallback}
        mount={local.clerk().__internal_mountOAuthConsent}
        unmount={local.clerk().__internal_unmountOAuthConsent}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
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
    const [local, rest] = splitProps(props, ['clerk', 'fallback']);
    return (
      <Portal
        component="OAuthDeviceVerification"
        fallback={local.fallback}
        mount={local.clerk().__internal_mountOAuthDeviceVerification}
        unmount={local.clerk().__internal_unmountOAuthDeviceVerification}
        updateProps={
          (local.clerk() as unknown as IsomorphicClerk).__internal_updateProps
        }
        props={rest}
      />
    );
  },
  { component: 'OAuthDeviceVerification', renderWhileLoading: true }
);
