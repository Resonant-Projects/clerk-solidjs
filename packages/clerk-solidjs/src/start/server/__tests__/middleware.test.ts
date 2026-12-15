import type { StartMiddleware } from '@solidjs/vite-plugin';
import { createSSRResponse } from '@solidjs/web';
import { expectTypeOf } from 'expect-type';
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
import { clerkMiddleware } from '../middleware';
import { requestEvent as fetchEvent, runStartMiddleware } from './request';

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

const clerkHeaders = () => {
  const headers = new Headers();
  headers.set('x-clerk-auth-status', 'signed-out');
  headers.append('set-cookie', '__session=a; Path=/');
  headers.append('set-cookie', '__client_uat=0; Path=/');
  return headers;
};

const options = {
  publishableKey: TEST_PUBLISHABLE_KEY,
  secretKey: 'sk_test_fake'
};

afterEach(() => {
  backend.authenticateRequest.mockReset();
  backend.clientOptions.length = 0;
  vi.unstubAllEnvs();
});

describe('clerkMiddleware types', () => {
  it('fits the Vite plugin middleware signature', () => {
    expectTypeOf(clerkMiddleware()).toMatchTypeOf<StartMiddleware>();
    expectTypeOf([clerkMiddleware()]).toMatchTypeOf<StartMiddleware[]>();
  });

  it('types auth() by the tokens it accepts', () => {
    // The functions are passed, not called: auth() needs a request to run.
    const session = () => auth();
    const apiKey = () => auth({ acceptsToken: 'api_key' });
    expectTypeOf(session).returns.toHaveProperty('redirectToSignIn');
    expectTypeOf(session).returns.toHaveProperty('userId');
    expectTypeOf<ReturnType<typeof session>['userId']>().toEqualTypeOf<
      string | null
    >();
    expectTypeOf(apiKey).returns.toHaveProperty('scopes');
  });
});

describe('clerkMiddleware request authentication', () => {
  it('copies Clerk response headers, keeping every Set-Cookie', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState(clerkHeaders()));

    const event = fetchEvent();
    const result = await clerkMiddleware(options)(
      event,
      async () => new Response()
    );

    expect(result.status).toBe(200);
    expect(result.headers.get('x-clerk-auth-status')).toBe('signed-out');
    expect(result.headers.getSetCookie()).toEqual([
      '__session=a; Path=/',
      '__client_uat=0; Path=/'
    ]);
  });

  it('stores the auth object and the client init state in locals', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());

    const event = fetchEvent();
    await clerkMiddleware(options)(event, async () => new Response());

    expect(event.locals.auth).toMatchObject({ userId: null });
    expect(event.locals.auth.redirectToSignIn).toBeTypeOf('function');
    expect(event.locals.clerkInitialState.__internal_clerk_state).toMatchObject(
      {
        __clerk_ssr_state: signedOutAuth(),
        __publishableKey: TEST_PUBLISHABLE_KEY
      }
    );
  });

  it('returns the handshake redirect with its headers', async () => {
    const headers = new Headers();
    headers.set('location', 'https://clerk.example.com/v1/client/handshake');
    headers.append('set-cookie', '__clerk_redirect_count=1');
    backend.authenticateRequest.mockResolvedValue(
      requestState(headers, { status: 'handshake' })
    );

    const result = (await clerkMiddleware(options)(
      fetchEvent(),
      async () => new Response()
    )) as Response;

    expect(result).toBeInstanceOf(Response);
    expect(result.status).toBe(307);
    expect(result.headers.get('location')).toBe(
      'https://clerk.example.com/v1/client/handshake'
    );
    expect(result.headers.getSetCookie()).toEqual(['__clerk_redirect_count=1']);
  });
});

describe('clerkMiddleware response handling', () => {
  const runRoute = (
    event: ReturnType<typeof fetchEvent>,
    next: () => Response | Promise<Response>
  ) => runStartMiddleware(clerkMiddleware(options), event, next);

  it('adds Clerk headers to a Response the route returns, at any status', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState(clerkHeaders()));
    const event = fetchEvent('http://localhost:3000/api/thing');

    const result = runRoute(event, async () => {
      expect(event.locals.auth).toMatchObject({ userId: null });
      return new Response('nope', { status: 403 });
    });
    const response = (await result) as Response;

    expect(response.status).toBe(403);
    expect(response.headers.get('x-clerk-auth-status')).toBe('signed-out');
    expect(response.headers.getSetCookie()).toEqual([
      '__session=a; Path=/',
      '__client_uat=0; Path=/'
    ]);
    // The start handler also copies staged cookies.
    expect(event.response.headers.getSetCookie()).toEqual([]);
  });

  it("never adds one request's cookies to a Response the route reuses", async () => {
    backend.authenticateRequest.mockResolvedValue(requestState(clerkHeaders()));
    const shared = new Response(null, { status: 204 });

    const response = (await runRoute(
      fetchEvent(),
      async () => shared
    )) as Response;

    expect(response).not.toBe(shared);
    expect(response.status).toBe(204);
    expect(response.headers.getSetCookie()).toHaveLength(2);
    expect(shared.headers.getSetCookie()).toEqual([]);
    expect(shared.headers.has('x-clerk-auth-status')).toBe(false);
  });

  it('keeps string-keyed extensions on a Response', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState(clerkHeaders()));
    const crossws = { open: vi.fn() };
    const upgrade = Object.assign(
      new Response('WebSocket upgrade is required.', { status: 426 }),
      { crossws }
    );

    const response = (await runRoute(
      fetchEvent(),
      async () => upgrade
    )) as Response & { crossws?: unknown };

    expect(response.status).toBe(426);
    expect(response.crossws).toBe(crossws);
    expect(response.headers.get('x-clerk-auth-status')).toBe('signed-out');
  });

  it("keeps Clerk's headers when the Response holds its state under symbol keys", async () => {
    backend.authenticateRequest.mockResolvedValue(requestState(clerkHeaders()));
    // Node 22's Response keeps its state and headers like this.
    const kHeaders = Symbol('headers');
    const route = Object.assign(
      new Response('ok', { headers: { 'x-route': 'yes' } }),
      { [kHeaders]: new Headers({ 'x-route': 'yes' }) }
    );

    const response = (await runRoute(
      fetchEvent(),
      async () => route
    )) as Response;

    expect(Object.getOwnPropertySymbols(response)).not.toContain(kHeaders);
    expect(response.headers.get('x-route')).toBe('yes');
    expect(response.headers.getSetCookie()).toHaveLength(2);
  });

  it('keeps headers on a returned error response', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState(clerkHeaders()));
    const event = fetchEvent();
    const response = await runRoute(
      event,
      () => new Response('route failure', { status: 409 })
    );
    expect(response.status).toBe(409);
    expect(await response.text()).toBe('route failure');
    expect(response.headers.getSetCookie()).toHaveLength(2);
    expect(event.response.headers.getSetCookie()).toEqual([]);
  });

  it('copies a Response with immutable headers to add them', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState(clerkHeaders()));
    const event = fetchEvent();
    const immutable = Response.redirect('https://example.com/elsewhere', 302);

    const response = (await runRoute(event, async () => immutable)) as Response;

    expect(response).not.toBe(immutable);
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(
      'https://example.com/elsewhere'
    );
    expect(response.headers.get('x-clerk-auth-status')).toBe('signed-out');
  });

  it('keeps headers on a response produced by the Solid renderer', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState(clerkHeaders()));
    const event = fetchEvent();
    const response = await runRoute(event, () =>
      createSSRResponse('<html></html>', event)
    );
    expect(await response.text()).toBe('<html></html>');
    expect(response.headers.get('x-clerk-auth-status')).toBe('signed-out');
    expect(response.headers.getSetCookie()).toHaveLength(2);
  });

  it('keeps Clerk headers on the error response when the route throws', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState(clerkHeaders()));
    const event = fetchEvent();
    const failure = new Error('route failed');

    const result = runRoute(event, async () => {
      throw failure;
    });

    await expect(result).rejects.toBe(failure);
    expect(event.response.headers.getSetCookie()).toHaveLength(2);
  });

  it('returns the handshake redirect without running the route', async () => {
    const headers = new Headers();
    headers.set('location', 'https://clerk.example.com/v1/client/handshake');
    backend.authenticateRequest.mockResolvedValue(
      requestState(headers, { status: 'handshake' })
    );
    const next = vi.fn();

    const response = (await runRoute(fetchEvent(), next)) as Response;

    expect(response.status).toBe(307);
    expect(next).not.toHaveBeenCalled();
  });
});

describe('clerkMiddleware options', () => {
  it('forwards every authenticateRequest option, and accepts any token type', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const organizationSyncOptions = { organizationPatterns: ['/orgs/:slug'] };

    await clerkMiddleware({
      ...options,
      machineSecretKey: 'ak_fake',
      organizationSyncOptions,
      satelliteAutoSync: true,
      clockSkewInMs: 1000,
      jwksCacheTtlInMs: 2000,
      skipJwksCache: true,
      headerType: ['JWT'],
      issuer: 'https://clerk.example.com',
      audience: 'my-api',
      authorizedParties: ['http://localhost:3000']
    })(fetchEvent(), async () => new Response());

    const [, authOptions] = backend.authenticateRequest.mock.calls[0]!;
    expect(authOptions).toMatchObject({
      acceptsToken: 'any',
      secretKey: 'sk_test_fake',
      machineSecretKey: 'ak_fake',
      publishableKey: TEST_PUBLISHABLE_KEY,
      organizationSyncOptions,
      satelliteAutoSync: true,
      clockSkewInMs: 1000,
      jwksCacheTtlInMs: 2000,
      skipJwksCache: true,
      headerType: ['JWT'],
      issuer: 'https://clerk.example.com',
      audience: 'my-api',
      authorizedParties: ['http://localhost:3000']
    });
    // One client, configured for the request and identifying the SDK.
    expect(backend.clientOptions.at(-1)).toMatchObject({
      secretKey: 'sk_test_fake',
      machineSecretKey: 'ak_fake',
      sdkMetadata: { name: `${PACKAGE_NAME}/start` },
      userAgent: `${PACKAGE_NAME}@${PACKAGE_VERSION}`
    });
  });

  it('uses an apiUrl passed in over the env and the publishable key', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    vi.stubEnv('CLERK_API_URL', 'https://api.from-env.example');

    await clerkMiddleware({ ...options, apiUrl: 'https://api.custom.example' })(
      fetchEvent(),
      async () => new Response()
    );

    expect(backend.authenticateRequest.mock.calls[0]![1].apiUrl).toBe(
      'https://api.custom.example'
    );
    expect(backend.clientOptions.at(-1)!.apiUrl).toBe(
      'https://api.custom.example'
    );
  });

  it('builds the client with an apiVersion passed in, which authenticateRequest cannot change', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    vi.stubEnv('CLERK_API_VERSION', 'v1');

    await clerkMiddleware({ ...options, apiVersion: 'v2' })(
      fetchEvent(),
      async () => new Response()
    );

    expect(backend.clientOptions.at(-1)!.apiVersion).toBe('v2');
    expect(backend.authenticateRequest.mock.calls[0]![1].apiVersion).toBe('v2');
  });

  it('reads the env per request, not at import', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const middleware = clerkMiddleware();

    vi.stubEnv('CLERK_SECRET_KEY', 'sk_test_first');
    vi.stubEnv('CLERK_PUBLISHABLE_KEY', TEST_PUBLISHABLE_KEY);
    await middleware(fetchEvent(), async () => new Response());
    vi.stubEnv('CLERK_SECRET_KEY', 'sk_test_second');
    await middleware(fetchEvent(), async () => new Response());

    expect(
      backend.authenticateRequest.mock.calls.map(([, o]) => o.secretKey)
    ).toEqual(['sk_test_first', 'sk_test_second']);
  });

  it('takes options from a callback, per request', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const callback = vi.fn(async ({ url }: { url: URL }) => ({
      ...options,
      signInUrl: `${url.origin}/login`
    }));

    const event = fetchEvent('http://localhost:3000/dashboard');
    await clerkMiddleware(callback)(event, async () => new Response());

    expect(callback).toHaveBeenCalledWith({
      url: expect.any(URL),
      event
    });
    expect(callback.mock.calls[0]![0].url.pathname).toBe('/dashboard');
    expect(backend.authenticateRequest.mock.calls[0]![1]).toMatchObject({
      signInUrl: 'http://localhost:3000/login'
    });
  });

  it('throws the shared missing-secret-key message', async () => {
    vi.stubEnv('CLERK_SECRET_KEY', '');

    await expect(
      clerkMiddleware({ publishableKey: TEST_PUBLISHABLE_KEY })(
        fetchEvent(),
        async () => new Response()
      )
    ).rejects.toThrow(/Missing secretKey/);
  });
});
