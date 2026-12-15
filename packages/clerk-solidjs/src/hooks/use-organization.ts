import { getCurrentOrganizationMembership } from '@clerk/shared/organization';
import { eventMethodCalled } from '@clerk/shared/telemetry';
import type {
  ClerkPaginatedResponse,
  GetDomainsParams,
  GetInvitationsParams,
  GetMembershipRequestParams,
  GetMembersParams,
  OrganizationDomainResource,
  OrganizationInvitationResource,
  OrganizationMembershipRequestResource,
  OrganizationMembershipResource
} from '@clerk/shared/types';
import { Accessor, createMemo } from 'solid-js';
import { useClerkInstanceContext } from '../contexts/clerk-instance';
import { useOrganizationContext } from '../contexts/organization';
import { useSessionContext } from '../contexts/session';
import {
  createCacheKeys,
  type ResourceCacheStableKey,
  STABLE_KEYS
} from '../query/keys';
import type {
  PagesOrInfiniteOptions,
  PaginatedHookConfig,
  PaginatedResources
} from '../types';
import { useAssertWrappedByClerkProvider } from './use-assert-wrapped-by-clerk-provider';
import { useAttemptToEnableOrganizations } from './use-attempt-to-enable-organizations';
import { createSafeValues, usePagesOrInfinite } from './use-pages-or-infinite';
import { recordTelemetryOnce } from './utils';

type UseOrganizationParams = {
  domains?: true | PaginatedHookConfig<GetDomainsParams>;
  membershipRequests?: true | PaginatedHookConfig<GetMembershipRequestParams>;
  memberships?: true | PaginatedHookConfig<GetMembersParams>;
  invitations?: true | PaginatedHookConfig<GetInvitationsParams>;
  /** @internal Skips the enable-organizations prompt, for Clerk's own components. */
  __internal_skipAttemptToEnableOrganizations?: boolean;
};

/**
 * The active organization, your membership in it, and paginated lists of its
 * domains, membership requests, memberships and invitations. Each list is
 * fetched only when its param is passed, as in @clerk/react.
 *
 * While Clerk loads, `isLoaded()` is `false` and every field is `undefined`.
 * With no active organization, `isLoaded()` is `true` and every field is
 * `null`.
 */
export const useOrganization = (params?: Accessor<UseOrganizationParams>) => {
  useAssertWrappedByClerkProvider('useOrganization');
  useAttemptToEnableOrganizations(
    'useOrganization',
    () => !params?.().__internal_skipAttemptToEnableOrganizations
  );

  const organization = useOrganizationContext();
  const session = useSessionContext();
  const clerk = useClerkInstanceContext();

  recordTelemetryOnce(clerk, () => eventMethodCalled('useOrganization'));

  const listParams =
    <K extends keyof UseOrganizationParams>(key: K) =>
    () =>
      params?.()[key];

  const domainSafeValues = createSafeValues(listParams('domains'), {
    initialPage: 1,
    pageSize: 10,
    keepPreviousData: false,
    infinite: false,
    enrollmentMode: undefined
  });

  const membershipRequestSafeValues = createSafeValues(
    listParams('membershipRequests'),
    {
      initialPage: 1,
      pageSize: 10,
      status: 'pending',
      keepPreviousData: false,
      infinite: false
    }
  );

  const membersSafeValues = createSafeValues(listParams('memberships'), {
    initialPage: 1,
    pageSize: 10,
    role: undefined,
    keepPreviousData: false,
    infinite: false,
    query: undefined
  });

  const invitationsSafeValues = createSafeValues(listParams('invitations'), {
    initialPage: 1,
    pageSize: 10,
    status: ['pending'],
    keepPreviousData: false,
    infinite: false
  });

  const domainParams = createMemo((): GetDomainsParams | undefined =>
    params?.().domains === undefined
      ? undefined
      : {
          initialPage: domainSafeValues().initialPage,
          pageSize: domainSafeValues().pageSize,
          enrollmentMode: domainSafeValues().enrollmentMode
        }
  );

  const membershipRequestParams = createMemo(
    (): GetMembershipRequestParams | undefined =>
      params?.().membershipRequests === undefined
        ? undefined
        : {
            initialPage: membershipRequestSafeValues().initialPage,
            pageSize: membershipRequestSafeValues().pageSize,
            status: membershipRequestSafeValues().status
          }
  );

  const membersParams = createMemo((): GetMembersParams | undefined =>
    params?.().memberships === undefined
      ? undefined
      : {
          initialPage: membersSafeValues().initialPage,
          pageSize: membersSafeValues().pageSize,
          role: membersSafeValues().role,
          query: membersSafeValues().query
        }
  );

  const invitationsParams = createMemo((): GetInvitationsParams | undefined =>
    params?.().invitations === undefined
      ? undefined
      : {
          initialPage: invitationsSafeValues().initialPage,
          pageSize: invitationsSafeValues().pageSize,
          status: invitationsSafeValues().status
        }
  );

  const createPaginatedList = <TParams extends PagesOrInfiniteOptions, TData>(
    stablePrefix: ResourceCacheStableKey,
    getFetcher: () =>
      ((params: TParams) => Promise<ClerkPaginatedResponse<TData>>) | undefined,
    safeValues: Accessor<PaginatedHookConfig<TParams>>,
    args: Accessor<TParams | undefined>
  ) =>
    usePagesOrInfinite<TParams, TData>(() => ({
      fetcher: getFetcher(),
      config: {
        keepPreviousData: safeValues().keepPreviousData,
        infinite: safeValues().infinite,
        enabled: !!args(),
        isSignedIn: organization() !== null,
        initialPage: safeValues().initialPage,
        pageSize: safeValues().pageSize
      },
      keys: createCacheKeys({
        stablePrefix,
        authenticated: true,
        tracked: { organizationId: organization()?.id },
        untracked: { args: args() }
      })
    }));

  const domains = createPaginatedList<
    GetDomainsParams,
    OrganizationDomainResource
  >(
    STABLE_KEYS.DOMAINS_KEY,
    () => organization()?.getDomains,
    domainSafeValues,
    domainParams
  );

  const membershipRequests = createPaginatedList<
    GetMembershipRequestParams,
    OrganizationMembershipRequestResource
  >(
    STABLE_KEYS.MEMBERSHIP_REQUESTS_KEY,
    () => organization()?.getMembershipRequests,
    membershipRequestSafeValues,
    membershipRequestParams
  );

  const memberships = createPaginatedList<
    GetMembersParams,
    OrganizationMembershipResource
  >(
    STABLE_KEYS.MEMBERSHIPS_KEY,
    () => organization()?.getMemberships,
    membersSafeValues,
    membersParams
  );

  const invitations = createPaginatedList<
    GetInvitationsParams,
    OrganizationInvitationResource
  >(
    STABLE_KEYS.INVITATIONS_KEY,
    () => organization()?.getInvitations,
    invitationsSafeValues,
    invitationsParams
  );

  // The four states of @clerk/shared's useOrganization: Clerk still loading,
  // no active organization, an organization rendered on the server before
  // clerk-js loads, and loaded.
  const state = createMemo(() => {
    const org = organization();
    if (org === undefined) return 'loading';
    if (org === null) return 'none';
    return clerk().loaded ? 'ready' : 'ssr';
  });

  const isLoaded = createMemo(() => state() !== 'loading');

  const list = <T>(resources: PaginatedResources<T>) =>
    createMemo(() => {
      switch (state()) {
        case 'none':
          return null;
        case 'ready':
          return resources;
        default:
          return undefined;
      }
    });

  const membership = createMemo(() => {
    switch (state()) {
      case 'none':
        return null;
      case 'ready':
        return getCurrentOrganizationMembership(
          session()?.user?.organizationMemberships ?? [],
          organization()!.id
        );
      default:
        return undefined;
    }
  });

  return {
    isLoaded,
    organization,
    membership,
    domains: list(domains),
    membershipRequests: list(membershipRequests),
    memberships: list(memberships),
    invitations: list(invitations)
  };
};
