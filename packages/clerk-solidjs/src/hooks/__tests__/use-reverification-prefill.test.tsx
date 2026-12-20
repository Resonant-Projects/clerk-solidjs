import { reverificationError } from '@clerk/shared/authorization-errors';
import type { ReverificationPrefill } from '@clerk/shared/types';
import { expectTypeOf } from 'expect-type';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  NeedsReverificationParameters,
  ReverificationResult,
  UseReverificationOptions,
  UseReverificationResultOptions
} from '../..';
import { ClerkProvider, useReverification } from '../..';
import { cleanup, render } from '../../__tests__/helpers/dom';
import {
  createFakeClerkJS,
  TEST_PUBLISHABLE_KEY
} from '../../__tests__/helpers/fake-clerk-js';

// `prefill`, from @clerk/shared 4.54.0's useReverification. clerk-js's modal
// saves `resetPassword.password` when the user resets a breached password to
// reverify, so a password form does not ask for the new password twice.

type PasswordParams = { newPassword: string; signOutOfOtherSessions?: boolean };

const passwordPrefill = (
  _userId: string,
  params: PasswordParams
): ReverificationPrefill => ({
  passwordReset: {
    newPassword: params.newPassword,
    signOutOfOtherSessions: Boolean(params.signOutOfOtherSessions)
  }
});

const setup = () => {
  const { clerkJS } = createFakeClerkJS();
  const openReverification = vi.fn();
  Object.assign(clerkJS, { __internal_openReverification: openReverification });
  return { clerkJS, openReverification };
};

const wrap = (
  clerkJS: ReturnType<typeof setup>['clerkJS'],
  fetcher: (...args: any[]) => Promise<any>,
  options?: UseReverificationOptions | UseReverificationResultOptions
) => {
  let wrapped!: (...args: any[]) => Promise<unknown>;
  const Probe = () => {
    wrapped = useReverification(fetcher, options as any);
    return null;
  };
  render(() => (
    <ClerkProvider publishableKey={TEST_PUBLISHABLE_KEY} Clerk={clerkJS as any}>
      <Probe />
    </ClerkProvider>
  ));
  return wrapped;
};

const needsReverification = () =>
  vi
    .fn()
    .mockResolvedValueOnce(reverificationError('strict'))
    .mockResolvedValueOnce('saved');

afterEach(() => {
  cleanup();
});

describe('useReverification with prefill', () => {
  it("passes the prefilled password to Clerk's modal", async () => {
    const { clerkJS, openReverification } = setup();
    const prefill = vi.fn(passwordPrefill);
    const update = wrap(clerkJS, needsReverification(), { prefill });

    const result = update('user_1', {
      newPassword: 'n3w-Passw0rd!',
      signOutOfOtherSessions: true
    });
    await vi.waitFor(() => expect(openReverification).toHaveBeenCalled());
    expect(prefill).toHaveBeenCalledExactlyOnceWith('user_1', {
      newPassword: 'n3w-Passw0rd!',
      signOutOfOtherSessions: true
    });
    const props = openReverification.mock.calls[0][0];
    expect(props.resetPassword).toEqual({
      password: 'n3w-Passw0rd!',
      signOutOfOtherSessions: true
    });

    props.afterVerification();
    await expect(result).resolves.toBe('saved');
    expect(prefill).toHaveBeenCalledTimes(1);
  });

  it('passes the call’s arguments without the result, with the flag', async () => {
    const { clerkJS, openReverification } = setup();
    const prefill = vi.fn(passwordPrefill);
    const update = wrap(clerkJS, needsReverification(), {
      passReverificationResult: true,
      prefill
    });

    void update('user_1', { newPassword: 'x' });
    await vi.waitFor(() => expect(openReverification).toHaveBeenCalled());
    expect(prefill).toHaveBeenCalledExactlyOnceWith('user_1', {
      newPassword: 'x'
    });
  });

  it('hands what prefill returned to onNeedsReverification', async () => {
    const { clerkJS, openReverification } = setup();
    const onNeedsReverification = vi.fn();
    const update = wrap(clerkJS, needsReverification(), {
      prefill: passwordPrefill,
      onNeedsReverification
    });

    const result = update('user_1', { newPassword: 'x' });
    await vi.waitFor(() => expect(onNeedsReverification).toHaveBeenCalled());
    expect(onNeedsReverification.mock.calls[0][0].prefill).toEqual({
      passwordReset: { newPassword: 'x', signOutOfOtherSessions: false }
    });
    onNeedsReverification.mock.calls[0][0].complete();
    await expect(result).resolves.toBe('saved');
    expect(openReverification).not.toHaveBeenCalled();
  });

  it('is not called when the fetcher needs no reverification', async () => {
    const { clerkJS } = setup();
    const prefill = vi.fn(passwordPrefill);
    const update = wrap(clerkJS, async () => 'saved', { prefill });

    await expect(update('user_1', { newPassword: 'x' })).resolves.toBe('saved');
    expect(prefill).not.toHaveBeenCalled();
  });

  it('rejects with what prefill throws, without opening the modal', async () => {
    const { clerkJS, openReverification } = setup();
    const failure = new Error('no password');
    const fetcher = needsReverification();
    const update = wrap(clerkJS, fetcher, {
      prefill: () => {
        throw failure;
      }
    });

    await expect(update('user_1')).rejects.toBe(failure);
    expect(openReverification).not.toHaveBeenCalled();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('leaves resetPassword out when prefill returns no reset', async () => {
    const { clerkJS, openReverification } = setup();
    const update = wrap(clerkJS, needsReverification(), {
      prefill: () => undefined
    });

    void update('user_1');
    await vi.waitFor(() => expect(openReverification).toHaveBeenCalled());
    expect(openReverification.mock.calls[0][0]).not.toHaveProperty(
      'resetPassword'
    );
  });
});

describe('useReverification prefill types', () => {
  type UpdatePassword = (
    reverification: ReverificationResult | undefined,
    userId: string,
    params: PasswordParams
  ) => Promise<string>;
  const updatePassword = {} as UpdatePassword;
  const loadUser = async (userId: string) => userId;

  it('types prefill’s parameters from the returned function’s', () => {
    const withResult = () =>
      useReverification(updatePassword, {
        passReverificationResult: true,
        prefill: (userId, params) => {
          expectTypeOf(userId).toEqualTypeOf<string>();
          expectTypeOf(params).toEqualTypeOf<PasswordParams>();
          return undefined;
        }
      });
    const plain = () =>
      useReverification(loadUser, {
        prefill: (userId) => {
          expectTypeOf(userId).toEqualTypeOf<string>();
          return undefined;
        }
      });
    const byNumber = (userId: number): ReverificationPrefill => ({
      passwordReset: {
        newPassword: String(userId),
        signOutOfOtherSessions: false
      }
    });
    const mismatched = () =>
      useReverification(loadUser, {
        // @ts-expect-error loadUser takes a string, not a number.
        prefill: byNumber
      });
    expect([withResult, plain, mismatched]).toHaveLength(3);
  });

  it('adds prefill to onNeedsReverification’s parameters', () => {
    expectTypeOf<NeedsReverificationParameters['prefill']>().toEqualTypeOf<
      ReverificationPrefill | undefined
    >();
  });
});
