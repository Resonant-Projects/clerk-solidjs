export { auth } from './auth';
export type { AuthHelper } from './auth';
export { clerkClient } from './clerk-client';
export { clerkMiddleware } from './middleware';
export type { ClerkMiddleware } from './middleware';
export type {
  ClerkMiddlewareOptions,
  ClerkMiddlewareOptionsCallback,
  ClerkRequestEvent,
  ContentSecurityPolicyDirective,
  ContentSecurityPolicyOptions,
  FrontendApiProxyOptions,
  LoaderOptions,
  SessionAuthObjectWithRedirect
} from './types';

export { createClerkClient, verifyToken } from '@clerk/backend';
export {
  reverificationError,
  reverificationErrorResponse
} from '@clerk/shared/authorization-errors';

/**
 * Resource, auth object, and webhook event types re-exported from `@clerk/backend`.
 */
export type {
  AllowlistIdentifier,
  AuthObject,
  Client,
  EmailAddress,
  ExternalAccount,
  Invitation,
  MachineAuthObject,
  OauthAccessToken,
  Organization,
  OrganizationDomain,
  OrganizationInvitation,
  OrganizationMembership,
  OrganizationMembershipPublicUserData,
  OrganizationMembershipRole,
  PhoneNumber,
  SMSMessage,
  Session,
  SessionAuthObject,
  SignInToken,
  Token,
  User,
  WebhookEvent,
  WebhookEventType
} from '@clerk/backend';
