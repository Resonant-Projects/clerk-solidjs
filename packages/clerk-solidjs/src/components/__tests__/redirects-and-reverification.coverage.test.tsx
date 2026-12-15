import { reverificationError } from '@clerk/shared/authorization-errors';
import { createRouter, memoryHistory } from '@solidjs/router';
import { createSignal } from 'solid-js';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ClerkProvider,
  RedirectToSignIn,
  RedirectToSignUp,
  RedirectToTasks,
  Show,
  useReverification
} from '../..';
import { cleanup, render, screen } from '../../__tests__/helpers/dom';
import {
  createFakeClerkJS,
  TEST_PUBLISHABLE_KEY
} from '../../__tests__/helpers/fake-clerk-js';
import * as errors from '../../errors';
import { ClerkProvider as StartClerkProvider } from '../../start/client';
import {
  seedClerkHydration,
  signedInInitState
} from '../../start/client/__tests__/fixtures';

const Router = createRouter({ history: memoryHistory(), routes: [] });

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const createRedirectClerk = () => {
  const { clerkJS, emit } = createFakeClerkJS();
  const redirects = {
    redirectToSignIn: vi.fn(async (opts?: object) => {
      JSON.stringify(opts);
    }),
    redirectToSignUp: vi.fn(async (opts?: object) => {
      JSON.stringify(opts);
    }),
    redirectToTasks: vi.fn(async (opts?: object) => {
      JSON.stringify(opts);
    }),
    __internal_openReverification: vi.fn()
  };
  return { clerkJS: Object.assign(clerkJS, redirects), emit };
};

describe('RedirectToSignIn / RedirectToSignUp / RedirectToTasks with routerPush & routerReplace', () => {
  it('passes routerPush and routerReplace to clerk-js and fires RedirectToSignIn / RedirectToSignUp strictly once with redirect URL props', async () => {
    const { clerkJS, emit } = createRedirectClerk();
    const routerPush = vi.fn();
    const routerReplace = vi.fn();
    const [forceUrl, setForceUrl] = createSignal('/dashboard');
    const [fallbackUrl, setFallbackUrl] = createSignal('/home');

    render(() => (
      <ClerkProvider
        publishableKey={TEST_PUBLISHABLE_KEY}
        Clerk={clerkJS as any}
        routerPush={routerPush}
        routerReplace={routerReplace}
      >
        <RedirectToSignIn
          signInForceRedirectUrl={forceUrl()}
          signInFallbackRedirectUrl={fallbackUrl()}
          redirectUrl="/legacy"
        />
        <RedirectToSignUp
          signUpForceRedirectUrl={forceUrl()}
          signUpFallbackRedirectUrl={fallbackUrl()}
          redirectUrl="/legacy-up"
        />
        <RedirectToTasks redirectUrl={forceUrl()} />
      </ClerkProvider>
    ));

    await vi.waitFor(() => {
      expect(clerkJS.redirectToSignIn).toHaveBeenCalledOnce();
      expect(clerkJS.redirectToSignUp).toHaveBeenCalledOnce();
      expect(clerkJS.redirectToTasks).toHaveBeenCalledOnce();
    });

    expect(clerkJS.load.mock.calls[0]![0]).toMatchObject({
      routerPush,
      routerReplace
    });
    expect(clerkJS.redirectToSignIn).toHaveBeenCalledWith({
      signInForceRedirectUrl: '/dashboard',
      signInFallbackRedirectUrl: '/home',
      redirectUrl: '/legacy'
    });
    expect(clerkJS.redirectToSignUp).toHaveBeenCalledWith({
      signUpForceRedirectUrl: '/dashboard',
      signUpFallbackRedirectUrl: '/home',
      redirectUrl: '/legacy-up'
    });
    expect(clerkJS.redirectToTasks).toHaveBeenCalledWith({
      redirectUrl: '/dashboard'
    });

    // Updating reactive props or emitting new Clerk resources must not re-fire redirects.
    setForceUrl('/settings');
    setFallbackUrl('/welcome');
    emit({ user: null, session: null });
    await Promise.resolve();

    expect(clerkJS.redirectToSignIn).toHaveBeenCalledOnce();
    expect(clerkJS.redirectToSignUp).toHaveBeenCalledOnce();
    expect(clerkJS.redirectToTasks).toHaveBeenCalledOnce();
  });
});

describe('useReverification error handling edge cases', () => {
  const wrap = <F extends (...args: any[]) => Promise<any>>(
    clerkJS: ReturnType<typeof createRedirectClerk>['clerkJS'],
    fetcher: F
  ) => {
    let wrapped!: (...args: Parameters<F>) => Promise<unknown>;
    const Probe = () => {
      wrapped = useReverification(fetcher);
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
    return wrapped;
  };

  it('rejects with reverification_cancelled when Clerk modal is cancelled and does not retry', async () => {
    const { clerkJS } = createRedirectClerk();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(reverificationError('strict'));
    const run = wrap(clerkJS, fetcher);

    const pending = run('arg_1');
    await vi.waitFor(() =>
      expect(clerkJS.__internal_openReverification).toHaveBeenCalledOnce()
    );

    clerkJS.__internal_openReverification.mock.calls[0]![0].afterVerificationCancelled();

    let caught: unknown;
    try {
      await pending;
    } catch (err) {
      caught = err;
    }
    expect(errors.isReverificationCancelledError(caught)).toBe(true);
    expect(errors.isClerkRuntimeError(caught)).toBe(true);
    expect(fetcher).toHaveBeenCalledOnce();
  });

  it('rethrows non-reverification ClerkAPIResponseError without opening the modal', async () => {
    const { clerkJS } = createRedirectClerk();
    const lockedError = new errors.ClerkAPIResponseError('Account locked', {
      status: 423,
      data: [
        {
          code: 'user_locked',
          message: 'Account locked',
          meta: { lockout_expires_in_seconds: 900 }
        }
      ]
    });
    const run = wrap(clerkJS, async () => {
      throw lockedError;
    });

    await expect(run()).rejects.toBe(lockedError);
    expect(clerkJS.__internal_openReverification).not.toHaveBeenCalled();
  });

  it('propagates an error thrown by the retry after successful reverification', async () => {
    const { clerkJS } = createRedirectClerk();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(reverificationError('strict'))
      .mockRejectedValueOnce(new Error('downstream failed'));
    const run = wrap(clerkJS, fetcher);

    const pending = run();
    await vi.waitFor(() =>
      expect(clerkJS.__internal_openReverification).toHaveBeenCalledOnce()
    );

    clerkJS.__internal_openReverification.mock.calls[0]![0].afterVerification();
    await expect(pending).rejects.toThrow('downstream failed');
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('detects a reverification hint returned inside a Response body and retries', async () => {
    const { clerkJS } = createRedirectClerk();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json(reverificationError('strict'), { status: 403 })
      )
      .mockResolvedValueOnce(Response.json({ updated: true }));
    const run = wrap(clerkJS, fetcher);

    const pending = run();
    await vi.waitFor(() =>
      expect(clerkJS.__internal_openReverification).toHaveBeenCalledOnce()
    );

    clerkJS.__internal_openReverification.mock.calls[0]![0].afterVerification();
    await expect(pending).resolves.toEqual({ updated: true });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('rejects cleanly when a Response body is not valid JSON', async () => {
    const { clerkJS } = createRedirectClerk();
    const run = wrap(
      clerkJS,
      async () => new Response('not-json', { status: 500 })
    );

    await expect(run()).rejects.toThrow();
    expect(clerkJS.__internal_openReverification).not.toHaveBeenCalled();
  });
});

describe('SolidStart client hydration handoff edge cases', () => {
  it('renders signed-out state synchronously from the hydration registry before clerk-js loads', () => {
    const { clerkJS } = createFakeClerkJS();
    clerkJS.load.mockImplementation(() => new Promise<void>(() => {}));

    const signedOut = signedInInitState();
    signedOut.__internal_clerk_state.__clerk_ssr_state = {
      ...signedOut.__internal_clerk_state.__clerk_ssr_state,
      userId: null,
      sessionId: null,
      sessionStatus: null
    } as any;
    seedClerkHydration(signedOut);

    render(() => (
      <Router>
        {() => (
          <StartClerkProvider Clerk={clerkJS as any}>
            <Show when="signed-in">
              <p>signed-in</p>
            </Show>
            <Show when="signed-out">
              <p>signed-out</p>
            </Show>
          </StartClerkProvider>
        )}
      </Router>
    ));

    expect(screen.getByText('signed-out')).toBeTruthy();
    expect(screen.queryByText('signed-in')).toBeNull();
  });

  it('falls back to VITE_CLERK_PUBLISHABLE_KEY when the hydration registry is absent and lets explicit props win', async () => {
    const { clerkJS } = createFakeClerkJS();
    vi.stubEnv('VITE_CLERK_PUBLISHABLE_KEY', TEST_PUBLISHABLE_KEY);
    vi.stubEnv('VITE_CLERK_TELEMETRY_DEBUG', 'true');

    render(() => (
      <Router>
        {() => (
          <StartClerkProvider
            Clerk={clerkJS as any}
            signInUrl="/custom-sign-in"
            telemetry={false}
          >
            <p>app</p>
          </StartClerkProvider>
        )}
      </Router>
    ));

    await vi.waitFor(() => expect(clerkJS.load).toHaveBeenCalled());
    expect(clerkJS.load.mock.calls[0]![0]).toMatchObject({
      publishableKey: TEST_PUBLISHABLE_KEY,
      signInUrl: '/custom-sign-in',
      telemetry: false
    });
  });
});
