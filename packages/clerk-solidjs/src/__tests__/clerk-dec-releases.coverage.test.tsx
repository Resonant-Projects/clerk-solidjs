import type {
  ClerkAPIError,
  LocalizationResource,
  OrganizationAccessDomainOwnership,
  OrganizationAccessPolicyResource,
  OrganizationMembershipResource,
  OrganizationResource,
  SignedInSessionResource,
  UserResource
} from '@clerk/shared/types';
import { cleanup, render } from '@solidjs/testing-library';
import { expectTypeOf } from 'expect-type';
import { createSignal } from 'solid-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ClerkProviderProps } from '..';
import { ClerkProvider, useOrganization } from '..';
import * as errors from '../errors';
import {
  createFakeClerkJS,
  TEST_PUBLISHABLE_KEY
} from './helpers/fake-clerk-js';

afterEach(() => {
  cleanup();
});

describe('@clerk/shared 4.53.0: ClerkAPIError.meta.lockoutExpiresInSeconds', () => {
  it('parses lockout_expires_in_seconds onto ClerkAPIResponseError and narrows with isClerkAPIResponseError', () => {
    const raw: unknown = new errors.ClerkAPIResponseError('Account locked', {
      status: 423,
      data: [
        {
          code: 'user_locked',
          message: 'Account locked',
          long_message: 'Your account is locked. Try again later.',
          meta: { lockout_expires_in_seconds: 1800 }
        }
      ]
    });

    expect(errors.isClerkAPIResponseError(raw)).toBe(true);
    if (!errors.isClerkAPIResponseError(raw)) {
      throw new Error('expected ClerkAPIResponseError');
    }

    expect(raw.errors[0]?.code).toBe('user_locked');
    expect(raw.errors[0]?.meta?.lockoutExpiresInSeconds).toBe(1800);
    expectTypeOf<
      NonNullable<ClerkAPIError['meta']>['lockoutExpiresInSeconds']
    >().toEqualTypeOf<number | undefined>();
  });

  it('leaves lockoutExpiresInSeconds undefined when lockout has no expiry', () => {
    const error = new errors.ClerkAPIResponseError('Account locked', {
      status: 423,
      data: [
        {
          code: 'user_locked',
          message: 'Account locked',
          meta: {}
        }
      ]
    });

    expect(errors.isClerkAPIResponseError(error)).toBe(true);
    expect(error.errors[0]?.meta?.lockoutExpiresInSeconds).toBeUndefined();
  });
});

describe('@clerk/shared 4.53.0: localization.unstable__errors.verification_failed', () => {
  it('accepts unstable__errors.verification_failed in ClerkProviderProps and LocalizationResource types', () => {
    expectTypeOf<
      NonNullable<LocalizationResource['unstable__errors']>
    >().toHaveProperty('verification_failed');

    expectTypeOf({
      publishableKey: TEST_PUBLISHABLE_KEY,
      children: '',
      localization: {
        unstable__errors: {
          verification_failed: 'Verification failed. Please try again.'
        }
      }
    }).toMatchTypeOf<ClerkProviderProps>();
  });

  it('forwards localization.unstable__errors.verification_failed to clerk-js load and prop updates', async () => {
    const { clerkJS } = createFakeClerkJS();
    const [message, setMessage] = createSignal('Initial verification error');

    render(() => (
      <ClerkProvider
        publishableKey={TEST_PUBLISHABLE_KEY}
        Clerk={clerkJS as any}
        localization={{
          unstable__errors: {
            verification_failed: message()
          }
        }}
      >
        <p>app</p>
      </ClerkProvider>
    ));

    await vi.waitFor(() => expect(clerkJS.load).toHaveBeenCalled());
    expect(clerkJS.load.mock.calls[0]![0]).toMatchObject({
      localization: {
        unstable__errors: {
          verification_failed: 'Initial verification error'
        }
      }
    });

    setMessage('Updated verification error');
    await vi.waitFor(() =>
      expect(clerkJS.__internal_updateProps).toHaveBeenCalledWith({
        options: {
          localization: {
            unstable__errors: {
              verification_failed: 'Updated verification error'
            }
          }
        }
      })
    );
  });
});

describe('@clerk/shared 4.52.0: OrganizationResource access-policy methods via useOrganization()', () => {
  it('types experimental access-policy methods on useOrganization().organization()', () => {
    type Org = NonNullable<
      ReturnType<ReturnType<typeof useOrganization>['organization']>
    >;

    expectTypeOf<Org>().toHaveProperty('getAccessPolicies');
    expectTypeOf<Org>().toHaveProperty('getAccessPolicy');
    expectTypeOf<Org>().toHaveProperty('createAccessPolicy');
    expectTypeOf<Org>().toHaveProperty(
      'prepareAccessPolicyOwnershipVerification'
    );
    expectTypeOf<Org>().toHaveProperty(
      'attemptAccessPolicyOwnershipVerification'
    );
  });

  it('exposes and invokes access-policy methods from useOrganization().organization()', async () => {
    const policy = {
      id: 'oap_1',
      organizationId: 'org_1',
      name: 'Verified domains only'
    } as unknown as OrganizationAccessPolicyResource;
    const ownership = {
      domain: 'acme.example.com',
      status: 'verified'
    } as unknown as OrganizationAccessDomainOwnership;

    const getAccessPolicies = vi.fn(async () => ({
      data: [policy],
      total_count: 1
    }));
    const getAccessPolicy = vi.fn(async () => policy);
    const createAccessPolicy = vi.fn(async () => policy);
    const prepareAccessPolicyOwnershipVerification = vi.fn(async () => ({
      data: [ownership],
      total_count: 1
    }));
    const attemptAccessPolicyOwnershipVerification = vi.fn(async () => ({
      data: [ownership],
      total_count: 1
    }));

    const organization = {
      id: 'org_1',
      getAccessPolicies,
      getAccessPolicy,
      createAccessPolicy,
      prepareAccessPolicyOwnershipVerification,
      attemptAccessPolicyOwnershipVerification
    } as unknown as OrganizationResource;

    const user = {
      id: 'user_1',
      organizationMemberships: [
        {
          id: 'orgmem_1',
          role: 'org:admin',
          permissions: [],
          organization: { id: 'org_1' }
        } as unknown as OrganizationMembershipResource
      ]
    } as unknown as UserResource;

    const session = {
      id: 'sess_1',
      status: 'active',
      user,
      lastActiveToken: { jwt: { claims: {} } }
    } as unknown as SignedInSessionResource;

    const { clerkJS } = createFakeClerkJS({ user, session, organization });

    let result!: ReturnType<typeof useOrganization>;
    const Probe = () => {
      result = useOrganization();
      return null;
    };

    render(() => (
      <ClerkProvider
        publishableKey={TEST_PUBLISHABLE_KEY}
        Clerk={clerkJS as any}
      >
        <Probe />
      </ClerkProvider>
    ));

    await vi.waitFor(() => expect(result.isLoaded()).toBe(true));
    const org = result.organization()!;
    expect(org).toBe(organization);

    await expect(
      org.getAccessPolicies({ initialPage: 1, pageSize: 10 })
    ).resolves.toEqual({ data: [policy], total_count: 1 });
    expect(getAccessPolicies).toHaveBeenCalledWith({
      initialPage: 1,
      pageSize: 10
    });

    await expect(org.getAccessPolicy({ policyId: 'oap_1' })).resolves.toBe(
      policy
    );
    expect(getAccessPolicy).toHaveBeenCalledWith({ policyId: 'oap_1' });

    await expect(
      org.createAccessPolicy({ name: 'Verified domains only' } as any)
    ).resolves.toBe(policy);
    expect(createAccessPolicy).toHaveBeenCalledWith({
      name: 'Verified domains only'
    });

    await expect(
      org.prepareAccessPolicyOwnershipVerification({
        domains: ['acme.example.com']
      })
    ).resolves.toEqual({ data: [ownership], total_count: 1 });

    await expect(
      org.attemptAccessPolicyOwnershipVerification({
        domains: ['acme.example.com']
      })
    ).resolves.toEqual({ data: [ownership], total_count: 1 });
  });
});
