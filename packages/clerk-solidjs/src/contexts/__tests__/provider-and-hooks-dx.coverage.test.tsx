import type { ClerkStatus } from '@clerk/shared/types';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ClerkDegraded,
  ClerkFailed,
  ClerkLoaded,
  ClerkLoading,
  ClerkProvider,
  RedirectToSignIn,
  RedirectToSignUp,
  Show,
  useAuth,
  useClerk,
  useOrganization,
  useOrganizationList,
  useReverification,
  useSession,
  useSessionList,
  useSignIn,
  useSignUp,
  useUser
} from '../..';
import { cleanup, render, screen } from '../../__tests__/helpers/dom';
import {
  createFakeClerkJS,
  TEST_PUBLISHABLE_KEY
} from '../../__tests__/helpers/fake-clerk-js';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const createStatusClerk = (initialLoadedStatus: ClerkStatus = 'ready') => {
  const { clerkJS } = createFakeClerkJS();
  const handlers = new Set<(status: ClerkStatus) => void>();
  let status: ClerkStatus = 'loading';
  const setStatus = (next: ClerkStatus) => {
    status = next;
    handlers.forEach((handler) => handler(next));
  };
  const withStatus = Object.assign(clerkJS, {
    get status() {
      return status;
    },
    on: vi.fn(
      (
        _event: 'status',
        handler: (status: ClerkStatus) => void,
        opts?: { notify?: boolean }
      ) => {
        handlers.add(handler);
        if (opts?.notify) handler(status);
      }
    ),
    off: vi.fn((_event: 'status', handler: (status: ClerkStatus) => void) => {
      handlers.delete(handler);
    })
  });
  clerkJS.load.mockImplementation(async () => {
    clerkJS.loaded = true;
    setStatus(initialLoadedStatus);
  });
  return { clerkJS: withStatus, setStatus };
};

describe('ClerkProvider publishableKey & nesting validation on client', () => {
  it('throws when publishableKey is missing and no env var is set', () => {
    expect(() =>
      render(() => (
        <ClerkProvider>
          <p>app</p>
        </ClerkProvider>
      ))
    ).toThrow(/Clerk keys are missing/);
  });

  it('throws when publishableKey is an empty string even if VITE_CLERK_PUBLISHABLE_KEY is set', () => {
    vi.stubEnv('VITE_CLERK_PUBLISHABLE_KEY', TEST_PUBLISHABLE_KEY);

    expect(() =>
      render(() => (
        <ClerkProvider publishableKey="">
          <p>app</p>
        </ClerkProvider>
      ))
    ).toThrow(/Clerk keys are missing/);
  });

  it('throws when publishableKey is malformed', () => {
    expect(() =>
      render(() => (
        <ClerkProvider publishableKey="pk_invalid_key">
          <p>app</p>
        </ClerkProvider>
      ))
    ).toThrow(/publishableKey passed to Clerk is invalid/);
  });

  it('throws when a Clerk constructor is passed without a publishableKey', () => {
    class FakeClerkCtor {}

    expect(() =>
      render(() => (
        <ClerkProvider Clerk={FakeClerkCtor as any}>
          <p>app</p>
        </ClerkProvider>
      ))
    ).toThrow(/Clerk keys are missing/);
  });

  it('throws when ClerkProvider is nested inside another ClerkProvider', () => {
    const { clerkJS } = createFakeClerkJS();

    expect(() =>
      render(() => (
        <ClerkProvider
          publishableKey={TEST_PUBLISHABLE_KEY}
          Clerk={clerkJS as any}
        >
          <ClerkProvider
            publishableKey={TEST_PUBLISHABLE_KEY}
            Clerk={clerkJS as any}
          >
            <p>nested</p>
          </ClerkProvider>
        </ClerkProvider>
      ))
    ).toThrow(/multiple <ClerkProvider> components/);
  });
});

describe('hooks called outside ClerkProvider', () => {
  it.each([
    ['useAuth', () => useAuth()],
    ['useUser', () => useUser()],
    ['useSession', () => useSession()],
    ['useSessionList', () => useSessionList()],
    ['useClerk', () => useClerk()],
    ['useOrganization', () => useOrganization()],
    ['useOrganizationList', () => useOrganizationList()],
    ['useReverification', () => useReverification(async () => 'ok')],
    ['useSignIn', () => useSignIn()],
    ['useSignUp', () => useSignUp()]
  ] as const)('%s throws a ClerkProvider error', (name, invoke) => {
    const Probe = () => {
      invoke();
      return null;
    };

    expect(() => render(() => <Probe />)).toThrow(
      new RegExp(`${name}.*ClerkProvider|ClerkProvider`)
    );
  });
});

describe('control components rendered outside ClerkProvider', () => {
  it.each([
    ['ClerkLoading', () => <ClerkLoading>loading</ClerkLoading>],
    ['ClerkLoaded', () => <ClerkLoaded>loaded</ClerkLoaded>],
    ['ClerkFailed', () => <ClerkFailed>failed</ClerkFailed>],
    ['ClerkDegraded', () => <ClerkDegraded>degraded</ClerkDegraded>],
    ['Show', () => <Show when="signed-in">secret</Show>],
    ['RedirectToSignIn', () => <RedirectToSignIn />],
    ['RedirectToSignUp', () => <RedirectToSignUp />]
  ] as const)('%s throws a ClerkProvider error', (_name, Component) => {
    expect(() => render(() => <Component />)).toThrow(/ClerkProvider/);
  });
});

describe('ClerkLoading / ClerkLoaded / ClerkDegraded / ClerkFailed transitions', () => {
  const StatusView = () => (
    <>
      <ClerkLoading>
        <p>loading</p>
      </ClerkLoading>
      <ClerkLoaded>
        <p>loaded</p>
      </ClerkLoaded>
      <ClerkDegraded>
        <p>degraded</p>
      </ClerkDegraded>
      <ClerkFailed>
        <p>failed</p>
      </ClerkFailed>
    </>
  );

  it('transitions loading -> ready -> degraded -> ready on recovery', async () => {
    const { clerkJS, setStatus } = createStatusClerk('ready');

    render(() => (
      <ClerkProvider
        publishableKey={TEST_PUBLISHABLE_KEY}
        Clerk={clerkJS as any}
      >
        <StatusView />
      </ClerkProvider>
    ));

    expect(screen.getByText('loading')).toBeTruthy();
    expect(await screen.findByText('loaded')).toBeTruthy();
    expect(screen.queryByText('degraded')).toBeNull();
    expect(screen.queryByText('failed')).toBeNull();

    setStatus('degraded');
    expect(await screen.findByText('degraded')).toBeTruthy();
    expect(screen.getByText('loaded')).toBeTruthy();

    setStatus('ready');
    await vi.waitFor(() => expect(screen.queryByText('degraded')).toBeNull());
    expect(screen.getByText('loaded')).toBeTruthy();
    expect(screen.queryByText('failed')).toBeNull();
  });

  it('transitions degraded -> error by dropping ClerkLoaded and ClerkDegraded and showing ClerkFailed', async () => {
    const { clerkJS, setStatus } = createStatusClerk('degraded');

    render(() => (
      <ClerkProvider
        publishableKey={TEST_PUBLISHABLE_KEY}
        Clerk={clerkJS as any}
      >
        <StatusView />
      </ClerkProvider>
    ));

    expect(await screen.findByText('degraded')).toBeTruthy();
    expect(screen.getByText('loaded')).toBeTruthy();

    setStatus('error');
    expect(await screen.findByText('failed')).toBeTruthy();
    expect(screen.queryByText('loaded')).toBeNull();
    expect(screen.queryByText('degraded')).toBeNull();
    expect(screen.queryByText('loading')).toBeNull();
  });

  it('transitions loading -> ready for a legacy clerk-js without status events', async () => {
    const { clerkJS } = createFakeClerkJS();

    render(() => (
      <ClerkProvider
        publishableKey={TEST_PUBLISHABLE_KEY}
        Clerk={clerkJS as any}
      >
        <StatusView />
      </ClerkProvider>
    ));

    expect(screen.getByText('loading')).toBeTruthy();
    expect(await screen.findByText('loaded')).toBeTruthy();
    expect(screen.queryByText('loading')).toBeNull();
    expect(screen.queryByText('degraded')).toBeNull();
    expect(screen.queryByText('failed')).toBeNull();
  });
});
