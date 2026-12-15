import type {
  OrganizationMembershipResource,
  OrganizationResource,
  SignedInSessionResource,
  UserResource
} from '@clerk/shared/types';
import type { JSX } from '@solidjs/web';
import { QueryClient } from '@tanstack/query-core';
import { createSignal, Show } from 'solid-js';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClerkProvider, useOrganization, useOrganizationList } from '../..';
import { cleanup, render } from '../../__tests__/helpers/dom';
import {
  createFakeClerkJS,
  TEST_PUBLISHABLE_KEY
} from '../../__tests__/helpers/fake-clerk-js';
import {
  __setClerkQueryClientForTest,
  getClerkQueryClient
} from '../../query/clerk-query-client';

type Page<T> = { data: T[]; total_count: number };

/** A fetcher over `total` numbered items that honours initialPage/pageSize. */
const pagedFetcher = (total: number, prefix = 'item') =>
  vi.fn(
    async (args?: {
      initialPage?: number;
      pageSize?: number;
    }): Promise<Page<{ id: string }>> => {
      const page = args?.initialPage ?? 1;
      const size = args?.pageSize ?? 10;
      const start = (page - 1) * size;
      const data = Array.from(
        { length: Math.max(0, Math.min(size, total - start)) },
        (_, i) => ({ id: `${prefix}_${start + i + 1}` })
      );
      return { data, total_count: total };
    }
  );

const buildOrganization = (getMemberships = pagedFetcher(25, 'mem')) =>
  ({
    id: 'org_1',
    getMemberships,
    getDomains: pagedFetcher(0),
    getInvitations: pagedFetcher(0),
    getMembershipRequests: pagedFetcher(0)
  }) as unknown as OrganizationResource;

const buildUser = (getOrganizationMemberships = pagedFetcher(3, 'om')) =>
  ({
    id: 'user_1',
    organizationMemberships: [
      {
        id: 'orgmem_1',
        role: 'org:admin',
        permissions: [],
        organization: { id: 'org_1' }
      } as unknown as OrganizationMembershipResource
    ],
    getOrganizationMemberships,
    getOrganizationInvitations: pagedFetcher(0),
    getOrganizationSuggestions: pagedFetcher(0)
  }) as unknown as UserResource;

const buildSession = (user: UserResource) =>
  ({
    id: 'sess_1',
    status: 'active',
    user,
    lastActiveToken: { jwt: { claims: {} } }
  }) as unknown as SignedInSessionResource;

const renderInProvider = (
  clerkJS: ReturnType<typeof createFakeClerkJS>['clerkJS'],
  ui: () => JSX.Element
) =>
  render(() => (
    <ClerkProvider publishableKey={TEST_PUBLISHABLE_KEY} Clerk={clerkJS as any}>
      {ui()}
    </ClerkProvider>
  ));

beforeEach(() => {
  __setClerkQueryClientForTest(
    new QueryClient({ defaultOptions: { queries: { retry: false } } })
  );
});

afterEach(() => {
  cleanup();
  __setClerkQueryClientForTest(undefined);
});

const signedInFixtures = (getMemberships = pagedFetcher(25, 'mem')) => {
  const user = buildUser();
  const organization = buildOrganization(getMemberships);
  return { user, organization, session: buildSession(user) };
};

describe('sign-out', () => {
  it('clears cached lists even after their hooks have unmounted', async () => {
    const { clerkJS, emit } = createFakeClerkJS(signedInFixtures());
    const [showList, setShowList] = createSignal(true);
    let result!: ReturnType<typeof useOrganization>;
    const Probe = () => {
      result = useOrganization(() => ({ memberships: true }));
      return null;
    };

    renderInProvider(clerkJS, () => (
      <Show when={showList()}>
        <Probe />
      </Show>
    ));
    await vi.waitFor(() =>
      expect(result.memberships()?.data()).toHaveLength(10)
    );
    const cache = getClerkQueryClient()!.getQueryCache();
    const membershipQueries = () =>
      cache.findAll({ queryKey: ['memberships'] }).length;
    expect(membershipQueries()).toBeGreaterThan(0);

    // Navigate away from the list, then sign out.
    setShowList(false);
    emit({ user: null, session: null, organization: null });

    await vi.waitFor(() => expect(membershipQueries()).toBe(0));
  });

  it("clears cached lists when sign-out passes through clerk-js's transitive state", async () => {
    const { clerkJS, emit } = createFakeClerkJS(signedInFixtures());
    const [showList, setShowList] = createSignal(true);
    let result!: ReturnType<typeof useOrganization>;
    const Probe = () => {
      result = useOrganization(() => ({ memberships: true }));
      return null;
    };

    renderInProvider(clerkJS, () => (
      <Show when={showList()}>
        <Probe />
      </Show>
    ));
    await vi.waitFor(() =>
      expect(result.memberships()?.data()).toHaveLength(10)
    );
    const cache = getClerkQueryClient()!.getQueryCache();
    const membershipQueries = () =>
      cache.findAll({ queryKey: ['memberships'] }).length;
    setShowList(false);

    // signOut() empties the resources first, then emits the signed-out state.
    emit({ user: undefined, session: undefined, organization: undefined });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(membershipQueries()).toBeGreaterThan(0);
    emit({ user: null, session: null, organization: null });

    await vi.waitFor(() => expect(membershipQueries()).toBe(0));
  });
});

describe('keepPreviousData across users', () => {
  it("never shows the previous user's list while the next user's first page loads", async () => {
    const userA = buildUser(pagedFetcher(3, 'a'));
    const userB = {
      ...buildUser(vi.fn(() => new Promise<never>(() => {})) as any),
      id: 'user_2'
    } as UserResource;
    const { clerkJS, emit } = createFakeClerkJS({
      user: userA,
      session: buildSession(userA),
      organization: null
    });
    let result!: ReturnType<typeof useOrganizationList>;
    const Probe = () => {
      result = useOrganizationList(() => ({
        userMemberships: { keepPreviousData: true }
      }));
      return null;
    };

    renderInProvider(clerkJS, () => <Probe />);
    await vi.waitFor(() =>
      expect(result.userMemberships()?.data()).toHaveLength(3)
    );

    // A signs out and B signs in, with the hook mounted the whole time.
    emit({ user: null, session: null });
    await vi.waitFor(() => expect(result.userMemberships()).toBeUndefined());
    emit({ user: userB, session: buildSession(userB) });
    await vi.waitFor(() => expect(result.userMemberships()).toBeDefined());
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(result.userMemberships()?.data()).toEqual([]);
  });

  it('keeps the previous page for the same user while the next one loads', async () => {
    let resolveSecond!: (value: Page<{ id: string }>) => void;
    const getOrganizationMemberships = vi.fn(
      async (args?: { initialPage?: number }) =>
        (args?.initialPage ?? 1) === 1
          ? { data: [{ id: 'om_1' }], total_count: 2 }
          : new Promise<Page<{ id: string }>>((resolve) => {
              resolveSecond = resolve;
            })
    );
    const user = buildUser(getOrganizationMemberships as any);
    const { clerkJS } = createFakeClerkJS({
      user,
      session: buildSession(user),
      organization: null
    });
    let result!: ReturnType<typeof useOrganizationList>;
    const Probe = () => {
      result = useOrganizationList(() => ({
        userMemberships: { pageSize: 1, keepPreviousData: true }
      }));
      return null;
    };

    renderInProvider(clerkJS, () => <Probe />);
    await vi.waitFor(() =>
      expect(result.userMemberships()?.data()).toEqual([{ id: 'om_1' }])
    );
    result.userMemberships()!.fetchNext();
    await vi.waitFor(() =>
      expect(getOrganizationMemberships).toHaveBeenCalledTimes(2)
    );
    // Page 2 is still loading, so page 1 stays on screen.
    expect(result.userMemberships()?.data()).toEqual([{ id: 'om_1' }]);
    resolveSecond({ data: [{ id: 'om_2' }], total_count: 2 });
    await vi.waitFor(() =>
      expect(result.userMemberships()?.data()).toEqual([{ id: 'om_2' }])
    );
  });
});

describe('useOrganizationList', () => {
  it('fetches the user memberships once Clerk has a user', async () => {
    const getOrganizationMemberships = pagedFetcher(3, 'om');
    const user = buildUser(getOrganizationMemberships);
    const { clerkJS } = createFakeClerkJS({
      user,
      session: buildSession(user),
      organization: null
    });
    let result!: ReturnType<typeof useOrganizationList>;
    const Probe = () => {
      result = useOrganizationList(() => ({ userMemberships: true }));
      return null;
    };

    renderInProvider(clerkJS, () => <Probe />);
    expect(result.isLoaded()).toBe(false);
    expect(result.userMemberships()).toBeUndefined();

    await vi.waitFor(() =>
      expect(result.userMemberships()?.data()).toHaveLength(3)
    );
    expect(result.isLoaded()).toBe(true);
    expect(result.userMemberships()?.count()).toBe(3);
    expect(getOrganizationMemberships).toHaveBeenCalledTimes(1);
  });
});
