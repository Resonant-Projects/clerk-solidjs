import type {
  OrganizationMembershipResource,
  OrganizationResource,
  SignedInSessionResource,
  UserResource
} from '@clerk/shared/types';
import { cleanup, render, screen } from '@solidjs/testing-library';
import { createSignal, For, untrack } from 'solid-js';
import { afterEach, describe, expect, it } from 'vitest';

import { ClerkProvider, Show } from '..';
import type { ShowProps } from '../components/control-components';
import {
  createFakeClerkJS,
  TEST_PUBLISHABLE_KEY
} from './helpers/fake-clerk-js';
import { int, mulberry32, pick } from './helpers/fuzz';

const organization = { id: 'org_1', slug: 'acme' } as OrganizationResource;
const user = {
  id: 'user_1',
  organizationMemberships: [
    {
      id: 'orgmem_1',
      role: 'org:admin',
      permissions: ['org:sys_memberships:manage'],
      organization: { id: 'org_1' }
    } as unknown as OrganizationMembershipResource
  ]
} as unknown as UserResource;
const session = (status: 'active' | 'pending', orgId?: string) =>
  ({
    id: 'sess_1',
    status,
    user,
    factorVerificationAge: [1, 1],
    lastActiveOrganizationId: orgId ?? null,
    lastActiveToken: {
      jwt: { claims: { sid: 'sess_1', fea: 'u:analytics', pla: 'u:pro' } }
    }
  }) as unknown as SignedInSessionResource;

type AuthState = 'out' | 'active' | 'active-no-org' | 'pending';
const STATES: AuthState[] = ['out', 'active', 'active-no-org', 'pending'];
const resources = (state: AuthState) => {
  if (state === 'out') return { session: null, user: null, organization: null };
  const withOrg = state !== 'active-no-org';
  return {
    session: session(
      state === 'pending' ? 'pending' : 'active',
      withOrg ? 'org_1' : undefined
    ),
    user,
    organization: withOrg ? organization : null
  };
};

interface Condition {
  label: string;
  when: ShowProps['when'];
  /** Whether it holds for a signed-in user, with or without the org. */
  holds: (withOrg: boolean) => boolean;
}
const CONDITIONS: Condition[] = [
  { label: 'signed-in', when: 'signed-in', holds: () => true },
  { label: 'role:admin', when: { role: 'org:admin' }, holds: (org) => org },
  { label: 'role:member', when: { role: 'org:member' }, holds: () => false },
  {
    label: 'perm:manage',
    when: { permission: 'org:sys_memberships:manage' },
    holds: (org) => org
  },
  {
    label: 'perm:other',
    when: { permission: 'org:billing:manage' },
    holds: () => false
  },
  {
    label: 'feature:analytics',
    when: { feature: 'analytics' },
    holds: () => true
  },
  { label: 'feature:sso', when: { feature: 'sso' }, holds: () => false },
  { label: 'plan:pro', when: { plan: 'pro' }, holds: () => true },
  { label: 'plan:free', when: { plan: 'free' }, holds: () => false },
  { label: 'fn:true', when: () => true, holds: () => true },
  { label: 'fn:false', when: () => false, holds: () => false },
  {
    label: 'fn:has-admin',
    when: (has) => has({ role: 'org:admin' }),
    holds: (org) => org
  }
];
const SIGNED_OUT: Condition = {
  label: 'signed-out',
  when: 'signed-out',
  holds: () => false
};

/** The oracle: what `<Show>` should render for a condition and auth state. */
const expected = (
  condition: Condition,
  state: AuthState,
  treatPendingAsSignedOut: boolean | undefined
) => {
  const signedIn =
    state !== 'out' &&
    !(state === 'pending' && treatPendingAsSignedOut !== false);
  if (condition === SIGNED_OUT) return !signedIn;
  return signedIn && condition.holds(state !== 'active-no-org');
};

interface Slot {
  condition: Condition;
  treatPending: boolean | undefined;
}

afterEach(() => cleanup());

describe('<Show> under fuzzed auth sequences', () => {
  it('matches the oracle across 25 seeds × 12 transitions × 10 slots, never creating children while unauthorized', async () => {
    for (let seed = 1; seed <= 25; seed++) {
      const rng = mulberry32(seed * 0x9e37);
      let state: AuthState = pick(rng, STATES);
      const { clerkJS, emit } = createFakeClerkJS(resources(state));
      const [slots, setSlots] = createSignal<Slot[]>(
        Array.from({ length: 10 }, () => ({
          condition: pick(rng, [...CONDITIONS, SIGNED_OUT]),
          treatPending: pick(rng, [undefined, true, false])
        }))
      );
      const violations: string[] = [];
      const Child = (props: { index: number }) => {
        // Read once: a Child is created for one slot at one moment.
        const index = untrack(() => props.index);
        const slot = untrack(slots)[index]!;
        if (!expected(slot.condition, state, slot.treatPending)) {
          violations.push(
            `seed ${seed}: slot ${index} ${slot.condition.label} created in ${state}`
          );
        }
        return <p>in-{index}</p>;
      };
      render(() => (
        <ClerkProvider
          publishableKey={TEST_PUBLISHABLE_KEY}
          Clerk={clerkJS as any}
        >
          <p>mounted</p>
          <For each={slots()}>
            {(slot, index) => (
              <Show
                when={slot.condition.when}
                treatPendingAsSignedOut={slot.treatPending}
                fallback={<p>out-{index()}</p>}
              >
                <Child index={index()} />
              </Show>
            )}
          </For>
        </ClerkProvider>
      ));
      await screen.findByText('mounted');
      await screen.findByText(/^(in|out)-0$/);

      const check = (step: number) => {
        untrack(slots).forEach((slot, index) => {
          const authorized = expected(slot.condition, state, slot.treatPending);
          const context = `seed ${seed} step ${step} slot ${index} ${slot.condition.label} pending=${String(slot.treatPending)} state=${state}`;
          expect(!!screen.queryByText(`in-${index}`), context).toBe(authorized);
          expect(!!screen.queryByText(`out-${index}`), context).toBe(
            !authorized
          );
        });
      };
      check(0);
      for (let step = 1; step <= 12; step++) {
        if (rng() < 0.7) {
          state = pick(rng, STATES);
          emit(resources(state));
        } else {
          // Swap one slot's condition, as a reactive `when` would.
          const index = int(rng, 10);
          setSlots((current) =>
            current.map((slot, i) =>
              i === index
                ? {
                    condition: pick(rng, [...CONDITIONS, SIGNED_OUT]),
                    treatPending: pick(rng, [undefined, true, false])
                  }
                : slot
            )
          );
        }
        await Promise.resolve();
        check(step);
      }
      expect(violations).toEqual([]);
      cleanup();
    }
  });

  it('follows rapid reactive when/treatPendingAsSignedOut changes on one Show (400 steps)', async () => {
    const rng = mulberry32(0x51ab);
    const { clerkJS } = createFakeClerkJS(resources('pending'));
    const [condition, setCondition] = createSignal<Condition>(CONDITIONS[0]!);
    const [treatPending, setTreatPending] = createSignal<boolean | undefined>();
    render(() => (
      <ClerkProvider
        publishableKey={TEST_PUBLISHABLE_KEY}
        Clerk={clerkJS as any}
      >
        <Show
          when={condition().when}
          treatPendingAsSignedOut={treatPending()}
          fallback={<p>out</p>}
        >
          <p>in</p>
        </Show>
      </ClerkProvider>
    ));
    await screen.findByText(/^(in|out)$/);
    for (let step = 0; step < 400; step++) {
      // Several synchronous writes between reads, as a burst of updates.
      for (let burst = 1 + int(rng, 3); burst > 0; burst--) {
        if (rng() < 0.5) setCondition(pick(rng, [...CONDITIONS, SIGNED_OUT]));
        else setTreatPending(pick(rng, [undefined, true, false]));
      }
      const current = untrack(condition);
      const pending = untrack(treatPending);
      const authorized = expected(current, 'pending', pending);
      const context = `step ${step} ${current.label} pending=${String(pending)}`;
      expect(!!screen.queryByText('in'), context).toBe(authorized);
      expect(!!screen.queryByText('out'), context).toBe(!authorized);
    }
  });
});
