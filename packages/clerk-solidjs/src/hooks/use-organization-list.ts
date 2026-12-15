import { eventMethodCalled } from '@clerk/shared/telemetry';
import type {
  ClerkPaginatedResponse,
  GetUserOrganizationInvitationsParams,
  GetUserOrganizationMembershipParams,
  GetUserOrganizationSuggestionsParams,
  OrganizationMembershipResource,
  OrganizationSuggestionResource,
  UserOrganizationInvitationResource
} from '@clerk/shared/types';
import { Accessor, createMemo } from 'solid-js';
import { useClerkInstanceContext } from '../contexts/clerk-instance';
import { useUserContext } from '../contexts/user';
import { IsomorphicClerk } from '../isomorphic-clerk';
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

type UseOrganizationListParams = {
  userMemberships?:
    true | PaginatedHookConfig<GetUserOrganizationMembershipParams>;
  userInvitations?:
    true | PaginatedHookConfig<GetUserOrganizationInvitationsParams>;
  userSuggestions?:
    true | PaginatedHookConfig<GetUserOrganizationSuggestionsParams>;
};

/**
 * The signed-in user's organization memberships, invitations and suggestions,
 * each fetched only when its param is passed, plus `createOrganization` and
 * `setActive`. The lists are `undefined` until Clerk has loaded a user.
 */
export const useOrganizationList = (
  params?: Accessor<UseOrganizationListParams>
) => {
  useAssertWrappedByClerkProvider('useOrganizationList');
  // A call without list params is not using organizations; the prompt is for
  // the lists.
  useAttemptToEnableOrganizations('useOrganizationList', () => {
    const current = params?.();
    return (
      current?.userMemberships !== undefined ||
      current?.userInvitations !== undefined ||
      current?.userSuggestions !== undefined
    );
  });

  const clerk = useClerkInstanceContext();
  const user = useUserContext();

  recordTelemetryOnce(clerk, () => eventMethodCalled('useOrganizationList'));

  const listParams =
    <K extends keyof UseOrganizationListParams>(key: K) =>
    () =>
      params?.()[key];

  const userMembershipsSafeValues = createSafeValues(
    listParams('userMemberships'),
    {
      initialPage: 1,
      pageSize: 10,
      keepPreviousData: false,
      infinite: false
    }
  );

  const userInvitationsSafeValues = createSafeValues(
    listParams('userInvitations'),
    {
      initialPage: 1,
      pageSize: 10,
      status: 'pending',
      keepPreviousData: false,
      infinite: false
    }
  );

  const userSuggestionsSafeValues = createSafeValues(
    listParams('userSuggestions'),
    {
      initialPage: 1,
      pageSize: 10,
      status: 'pending',
      keepPreviousData: false,
      infinite: false
    }
  );

  const userMembershipsParams = createMemo(
    (): GetUserOrganizationMembershipParams | undefined =>
      params?.().userMemberships === undefined
        ? undefined
        : {
            initialPage: userMembershipsSafeValues().initialPage,
            pageSize: userMembershipsSafeValues().pageSize
          }
  );

  const userInvitationsParams = createMemo(
    (): GetUserOrganizationInvitationsParams | undefined =>
      params?.().userInvitations === undefined
        ? undefined
        : {
            initialPage: userInvitationsSafeValues().initialPage,
            pageSize: userInvitationsSafeValues().pageSize,
            status: userInvitationsSafeValues().status
          }
  );

  const userSuggestionsParams = createMemo(
    (): GetUserOrganizationSuggestionsParams | undefined =>
      params?.().userSuggestions === undefined
        ? undefined
        : {
            initialPage: userSuggestionsSafeValues().initialPage,
            pageSize: userSuggestionsSafeValues().pageSize,
            status: userSuggestionsSafeValues().status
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
        isSignedIn: user() !== null,
        initialPage: safeValues().initialPage,
        pageSize: safeValues().pageSize
      },
      keys: createCacheKeys({
        stablePrefix,
        authenticated: true,
        tracked: { userId: user()?.id },
        untracked: { args: args() }
      })
    }));

  const memberships = createPaginatedList<
    GetUserOrganizationMembershipParams,
    OrganizationMembershipResource
  >(
    STABLE_KEYS.USER_MEMBERSHIPS_KEY,
    () => user()?.getOrganizationMemberships,
    userMembershipsSafeValues,
    userMembershipsParams
  );

  const invitations = createPaginatedList<
    GetUserOrganizationInvitationsParams,
    UserOrganizationInvitationResource
  >(
    STABLE_KEYS.USER_INVITATIONS_KEY,
    () => user()?.getOrganizationInvitations,
    userInvitationsSafeValues,
    userInvitationsParams
  );

  const suggestions = createPaginatedList<
    GetUserOrganizationSuggestionsParams,
    OrganizationSuggestionResource
  >(
    STABLE_KEYS.USER_SUGGESTIONS_KEY,
    () => user()?.getOrganizationSuggestions,
    userSuggestionsSafeValues,
    userSuggestionsParams
  );

  const isLoaded = createMemo(() => !!(clerk().loaded && user()));

  const createOrganization = (
    params: Parameters<IsomorphicClerk['createOrganization']>[0]
  ) => clerk().createOrganization(params);

  const setActive = (params: Parameters<IsomorphicClerk['setActive']>[0]) =>
    clerk().setActive(params);

  const list = <T>(resources: PaginatedResources<T>) =>
    createMemo(() => (isLoaded() ? resources : undefined));

  return {
    isLoaded,
    createOrganization,
    setActive,
    userMemberships: list(memberships),
    userInvitations: list(invitations),
    userSuggestions: list(suggestions)
  };
};
