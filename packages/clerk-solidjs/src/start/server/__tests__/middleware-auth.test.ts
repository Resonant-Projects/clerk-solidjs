import { provideRequestEvent } from '@solidjs/web/storage';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEST_PUBLISHABLE_KEY } from '../../../__tests__/helpers/fake-clerk-js';

const backend = vi.hoisted(() => ({
  authenticateRequest: vi.fn(),
  clientOptions: [] as Record<string, unknown>[]
}));

vi.mock('@clerk/backend', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@clerk/backend')>()),
  createClerkClient: (options: Record<string, unknown>) => {
    backend.clientOptions.push(options);
    return { authenticateRequest: backend.authenticateRequest };
  }
}));

import { auth } from '../auth';
import { clerkClient } from '../clerk-client';
import { clerkMiddleware } from '../middleware';
import { requestEvent as fetchEvent } from './request';

const signedOutAuth = () => ({
  sessionId: null,
  userId: null,
  sessionClaims: null,
  sessionStatus: null,
  isAuthenticated: false,
  tokenType: 'session_token'
});

const requestState = (
  headers = new Headers(),
  overrides: Record<string, unknown> = {}
) => ({
  status: 'signed-out',
  headers,
  isSignedIn: false,
  publishableKey: TEST_PUBLISHABLE_KEY,
  proxyUrl: '',
  domain: '',
  isSatellite: false,
  signInUrl: 'https://example.com/sign-in',
  signUpUrl: 'https://example.com/sign-up',
  afterSignInUrl: '',
  afterSignUpUrl: '',
  reason: 'session-token-and-uat-missing',
  message: '',
  toAuth: () => signedOutAuth(),
  ...overrides
});

const options = {
  publishableKey: TEST_PUBLISHABLE_KEY,
  secretKey: 'sk_test_fake'
};

afterEach(() => {
  backend.authenticateRequest.mockReset();
  backend.clientOptions.length = 0;
  vi.unstubAllEnvs();
});

describe('auth()', () => {
  const apiKeyAuth = {
    tokenType: 'api_key',
    isAuthenticated: true,
    id: 'ak_123',
    subject: 'user_1',
    userId: 'user_1',
    scopes: ['read']
  };

  /** Runs the middleware, then `fn` inside the same request. */
  const inRequest = async <T>(
    state: object,
    fn: () => T,
    init?: RequestInit
  ) => {
    backend.authenticateRequest.mockResolvedValue(state);
    const event = fetchEvent('http://localhost:3000/api/data', init);
    await clerkMiddleware(options)(event, async () => new Response());
    return provideRequestEvent(event, fn);
  };

  it('returns the session object by default, and machine tokens only when accepted', async () => {
    const state = requestState(new Headers(), {
      status: 'signed-in',
      toAuth: () => ({ ...apiKeyAuth })
    });

    const [session, apiKey, sessionOnly, any] = await inRequest(
      state,
      () => [
        auth(),
        auth({ acceptsToken: 'api_key' }),
        auth({ acceptsToken: 'session_token' }),
        auth({ acceptsToken: 'any' })
      ],
      { headers: { authorization: 'Bearer ak_123' } }
    );

    expect(session).toMatchObject({
      tokenType: 'session_token',
      isAuthenticated: false,
      userId: null
    });
    expect(apiKey).toMatchObject({
      tokenType: 'api_key',
      isAuthenticated: true,
      userId: 'user_1'
    });
    expect(sessionOnly).toMatchObject({ isAuthenticated: false });
    expect(any).toMatchObject({ tokenType: 'api_key' });
  });

  it('passes treatPendingAsSignedOut to the request state', async () => {
    const toAuth = vi.fn(() => signedOutAuth());
    await inRequest(requestState(new Headers(), { toAuth }), () =>
      auth({ treatPendingAsSignedOut: false })
    );

    expect(toAuth).toHaveBeenLastCalledWith({ treatPendingAsSignedOut: false });
  });

  it('gives the session object redirects to sign-in and sign-up that come back here', async () => {
    const { redirectToSignIn, redirectToSignUp } = await inRequest(
      requestState(),
      () => auth()
    );

    const toSignIn = redirectToSignIn();
    expect(toSignIn.status).toBe(307);
    const signInTarget = new URL(toSignIn.headers.get('location')!);
    expect(signInTarget.origin + signInTarget.pathname).toBe(
      'https://example.com/sign-in'
    );
    expect(signInTarget.searchParams.get('redirect_url')).toBe(
      'http://localhost:3000/api/data'
    );

    const toSignUp = redirectToSignUp({ returnBackUrl: '/welcome' });
    const signUpTarget = new URL(toSignUp.headers.get('location')!);
    expect(signUpTarget.pathname).toBe('/sign-up');
    expect(signUpTarget.searchParams.get('redirect_url')).toBe(
      'http://localhost:3000/welcome'
    );
  });

  it('sends a server function called from a page back to that page, not /_server', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const event = fetchEvent('http://localhost:3000/_server', {
      method: 'POST',
      headers: {
        'X-Server-Id': 'src/routes/protected.tsx#getProfile',
        referer: 'http://localhost:3000/protected?tab=2'
      }
    });
    await clerkMiddleware(options)(event, async () => new Response());

    const fromServerFunction = provideRequestEvent(event, () =>
      auth().redirectToSignIn()
    );
    expect(
      new URL(fromServerFunction.headers.get('location')!).searchParams.get(
        'redirect_url'
      )
    ).toBe('http://localhost:3000/protected?tab=2');
  });

  it('sends a single-flight render back to the page it renders, not the one that called the action', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    // An action on /dashboard that redirects to /protected.
    const event = fetchEvent('http://localhost:3000/_server', {
      method: 'POST',
      headers: {
        'X-Server-Id': 'src/routes/dashboard.tsx#save',
        referer: 'http://localhost:3000/dashboard'
      }
    });
    await clerkMiddleware(options)(event, async () => new Response());

    // SolidStart renders /protected with a page request that carries the
    // action's headers, X-Server-Id and Referer included.
    const pageEvent = {
      ...event,
      request: new Request('http://localhost:3000/protected?tab=2', {
        headers: new Headers(event.request.headers)
      })
    };
    const fromSingleFlight = provideRequestEvent(pageEvent, () =>
      auth().redirectToSignIn()
    );
    expect(
      new URL(fromSingleFlight.headers.get('location')!).searchParams.get(
        'redirect_url'
      )
    ).toBe('http://localhost:3000/protected?tab=2');
  });

  it("gives a single-flight render's return URL the public origin behind a proxy", async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const proxied = {
      'X-Server-Id': 'src/routes/dashboard.tsx#save',
      'x-forwarded-host': 'app.example.com',
      'x-forwarded-proto': 'https'
    };
    const event = fetchEvent('http://localhost:3000/_server', {
      method: 'POST',
      headers: proxied
    });
    await clerkMiddleware(options)(event, async () => new Response());

    const pageEvent = {
      ...event,
      request: new Request('http://localhost:3000/protected?tab=2', {
        headers: proxied
      })
    };
    const redirect = provideRequestEvent(pageEvent, () =>
      auth().redirectToSignIn()
    );
    expect(
      new URL(redirect.headers.get('location')!).searchParams.get(
        'redirect_url'
      )
    ).toBe('https://app.example.com/protected?tab=2');
  });

  it('explains what is missing outside a request or without the middleware', () => {
    expect(() => auth()).toThrow(/outside a request/);
    expect(() => provideRequestEvent(fetchEvent(), () => auth())).toThrow(
      /needs clerkMiddleware\(\)/
    );
  });
});

describe('the state handed to the browser', () => {
  it("reads the env from the request's Cloudflare bindings", async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const event = fetchEvent();
    // Where nitro's cloudflare-module preset puts the Worker's env.
    Object.assign(event.request, {
      runtime: {
        name: 'cloudflare',
        cloudflare: {
          env: {
            CLERK_SECRET_KEY: 'sk_test_from_binding',
            CLERK_CHECKOUT_CONTINUE_URL: '/billing/bound',
            CLERK_UNSAFE_DISABLE_DEVELOPMENT_MODE_CONSOLE_WARNING: 'true'
          }
        }
      }
    });

    await provideRequestEvent(event, () =>
      clerkMiddleware({ publishableKey: TEST_PUBLISHABLE_KEY })(
        event,
        async () => new Response()
      )
    );

    expect(backend.clientOptions.at(-1)).toMatchObject({
      secretKey: 'sk_test_from_binding'
    });
    expect(event.locals.clerkInitialState.__internal_clerk_state).toMatchObject(
      {
        __newSubscriptionRedirectUrl: '/billing/bound',
        __unsafeDisableDevelopmentModeConsoleWarning: true
      }
    );
  });

  it('keeps the Cloudflare bindings in a single-flight render, whose request is new', async () => {
    const original = new Request('http://localhost:3000/_server', {
      method: 'POST'
    }) as Request & { runtime?: unknown };
    original.runtime = {
      name: 'cloudflare',
      cloudflare: { env: { CLERK_SECRET_KEY: 'sk_test_from_binding' } }
    };
    // SolidStart copies the event and gives it a new page Request; the h3
    // event, and its request, are the original.
    const pageEvent = {
      ...fetchEvent(),
      request: new Request('http://localhost:3000/protected'),
      nativeEvent: { req: original }
    };

    provideRequestEvent(pageEvent, () => clerkClient());

    expect(backend.clientOptions.at(-1)).toMatchObject({
      secretKey: 'sk_test_from_binding'
    });
  });

  it('carries a server-only CLERK_CHECKOUT_CONTINUE_URL', async () => {
    vi.stubEnv('CLERK_CHECKOUT_CONTINUE_URL', '/billing/done');
    backend.authenticateRequest.mockResolvedValue(requestState());

    const event = fetchEvent();
    await clerkMiddleware(options)(event, async () => new Response());

    expect(
      event.locals.clerkInitialState.__internal_clerk_state
        .__newSubscriptionRedirectUrl
    ).toBe('/billing/done');
  });
});
