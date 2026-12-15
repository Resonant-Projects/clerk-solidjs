import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi
} from 'vitest';
import { TEST_PUBLISHABLE_KEY } from '../../../__tests__/helpers/fake-clerk-js';

const backend = vi.hoisted(() => ({
  authenticateRequest: vi.fn(),
  clientOptions: [] as Record<string, unknown>[],
  proxy: vi.fn()
}));

vi.mock('@clerk/backend', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@clerk/backend')>()),
  createClerkClient: (options: Record<string, unknown>) => {
    backend.clientOptions.push(options);
    return { authenticateRequest: backend.authenticateRequest };
  }
}));

vi.mock('@clerk/backend/proxy', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@clerk/backend/proxy')>()),
  clerkFrontendApiProxy: backend.proxy
}));

import {
  createClerkRequest,
  signedOutAuthObject
} from '@clerk/backend/internal';
import { clerkMiddleware } from '../middleware';
import { requestEvent as fetchEvent } from './request';

const SECRET_KEY = 'sk_test_fakesecretvalue';
const SESSION_COOKIE = '__session=eyJhbGciOiJSUzI1NiJ9.live.token; Path=/';

const signedOutAuth = () => ({
  sessionId: null,
  userId: null,
  orgId: null,
  sessionClaims: null,
  sessionStatus: null,
  isAuthenticated: false,
  tokenType: 'session_token',
  debug: () => ({ secretKey: 'sk_test' })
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
  signInUrl: '',
  signUpUrl: '',
  reason: 'session-token-and-uat-missing',
  message: '',
  toAuth: () => signedOutAuth(),
  ...overrides
});

const options = { publishableKey: TEST_PUBLISHABLE_KEY, secretKey: SECRET_KEY };

afterEach(() => {
  backend.authenticateRequest.mockReset();
  backend.proxy.mockReset();
  backend.clientOptions.length = 0;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('debug', () => {
  let log: MockInstance<typeof console.log>;
  beforeEach(() => {
    log = vi.spyOn(console, 'log').mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("logs the request's options, state and auth, with keys and cookies cut short", async () => {
    const headers = new Headers();
    headers.append('set-cookie', SESSION_COOKIE);
    backend.authenticateRequest.mockResolvedValue(requestState(headers));

    await clerkMiddleware({ ...options, debug: true })(
      fetchEvent(),
      async () => new Response()
    );

    const output = log.mock.calls.map((call) => call.join(' ')).join('\n');
    expect(output).toContain('[clerk debug start: clerkMiddleware]');
    expect(output).toContain('[clerk debug end: clerkMiddleware]');
    expect(output).toContain('session-token-and-uat-missing');
    expect(output).toContain('"secretKey": "sk_test…"');
    expect(output).toContain('__session=…');
    expect(output).not.toContain(SECRET_KEY);
    expect(output).not.toContain('live.token');
  });

  it("never logs the incoming request's credentials", async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());

    await clerkMiddleware({ ...options, debug: true })(
      fetchEvent(
        'http://localhost:3000/dashboard?__clerk_db_jwt=dvb_devbrowsersecret&__clerk_handshake=eyJhandshake&tab=1',
        {
          headers: {
            authorization: 'Bearer ak_live_machinetokensecret',
            'proxy-authorization': 'Basic cHJveHlzZWNyZXQ=',
            cookie: `__session=eyJsessionsecret; __client_uat=1700000000; theme=dark`,
            referer:
              'http://localhost:3000/sign-in?__clerk_ticket=tkt_impersonationticket&x=2',
            'x-forwarded-uri': '/accept?__clerk_ticket=tkt_forwardedticket',
            link: '<http://localhost:3000/x?__clerk_ticket=tkt_linkticket>; rel=preload, <https://app.example.com/accept?a=1&__cl%65rk_ticket=tkt_encodedlinkticket>; rel=next',
            'x-custom-token':
              'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyXzEifQ.c2lnbmF0dXJlc2VjcmV0',
            'x-network-path':
              '//app.example.com/accept?__clerk_ticket=tkt_networkpathticket',
            'x-original-url':
              '/accept?%5F%5Fclerk_ticket=tkt_encodedticket#%5F%5Fclerk_x=tkt_hashticket',
            'x-api-key': 'ak_bareheaderkey',
            'x-forwarded-proto': 'http',
            'user-agent': 'smoke-agent/1.0'
          }
        }
      ),
      async () => new Response()
    );

    const output = log.mock.calls.map((call) => call.join(' ')).join('\n');
    for (const secret of [
      'dvb_devbrowsersecret',
      'eyJhandshake',
      'ak_live_machinetokensecret',
      'eyJsessionsecret',
      '1700000000',
      'cHJveHlzZWNyZXQ',
      'tkt_impersonationticket',
      'tkt_forwardedticket',
      'tkt_encodedticket',
      'tkt_hashticket',
      'tkt_networkpathticket',
      'tkt_linkticket',
      'tkt_encodedlinkticket',
      'c2lnbmF0dXJlc2VjcmV0',
      'ak_bareheaderkey'
    ]) {
      expect(output).not.toContain(secret);
    }
    expect(output).toContain('Bearer …');
    expect(output).toContain('__session=…; __client_uat=…; theme=…');
    // The URL keeps its parameter names, and no value.
    expect(output).toContain(
      'http://localhost:3000/dashboard?__clerk_db_jwt=…&__clerk_handshake=…&tab=…'
    );
    expect(output).toContain('/sign-in?__clerk_ticket=…&x=…');
    // Headers that are not known to be safe are logged by name only.
    expect(output).toContain('"x-forwarded-uri": "…"');
    expect(output).toContain('"link": "…"');
    // Known-safe headers keep their values.
    expect(output).toContain('"x-forwarded-proto": "http"');
    expect(output).toContain('"user-agent": "smoke-agent/1.0"');
  });

  it("never logs credentials from the auth object's debug data", async () => {
    // @clerk/backend's debug() is its whole authenticate context: the
    // request with every header and cookie, the URL, and the options.
    const contextRequest = createClerkRequest(
      new Request(
        'http://localhost:3000/?__clerk_db_jwt=dvb_contexturlsecret',
        {
          headers: {
            authorization: 'Bearer ak_contextheadersecret',
            cookie:
              '__session=eyJcontextcookiesecret; __clerk_db_jwt=dvb_contextcookiesecret'
          }
        }
      )
    );
    const debugData = {
      cookieSuffix: 'suffix1',
      clerkRequest: contextRequest,
      clerkUrl: contextRequest.clerkUrl,
      secretKey: SECRET_KEY,
      machineSecretKey: 'ak_machinesecretvalue',
      publishableKey: TEST_PUBLISHABLE_KEY,
      domain: 'example.com',
      isSatellite: false,
      signInUrl:
        'https://accounts.example.com/sign-in?access_token=signinurlsecret',
      handshakeNonce: 'nonce_handshakesecret',
      clientUat: '1700000000',
      sessionTokenInCookie: 'eyJcontextcookiesecret',
      handshakeRedirectLoopCounter: 0,
      organizationSyncOptions: { organizationPatterns: ['/orgs/:slug'] },
      customField: 'customfieldsecret'
    };
    backend.authenticateRequest.mockResolvedValue(
      requestState(new Headers(), {
        toAuth: () => signedOutAuthObject(debugData as never)
      })
    );

    await clerkMiddleware({ ...options, debug: true })(
      fetchEvent(),
      async () => new Response()
    );

    const output = log.mock.calls.map((call) => call.join(' ')).join('\n');
    for (const secret of [
      'fakesecretvalue',
      'machinesecretvalue',
      'dvb_contexturlsecret',
      'ak_contextheadersecret',
      'contextcookiesecret',
      'signinurlsecret',
      'handshakesecret',
      '1700000000',
      'customfieldsecret'
    ]) {
      expect(output).not.toContain(secret);
    }
    expect(output).toContain('"machineSecretKey": "ak_mach…"');
    expect(output).toContain('"domain": "example.com"');
    expect(output).toContain('"isSatellite": false');
    expect(output).toContain('"handshakeRedirectLoopCounter": 0');
    expect(output).toContain('http://localhost:3000/?__clerk_db_jwt=…');
    expect(output).toContain('"cookies": [');
    expect(output).toContain(
      'https://accounts.example.com/sign-in?access_token=…'
    );
    expect(output).toContain('"/orgs/:slug"');
    expect(output).toContain('"customField": "…"');
  });

  it('logs options without query values or text it does not know', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());

    await clerkMiddleware({
      ...options,
      apiVersion: 'v1',
      signInUrl:
        'https://accounts.example.com/sign-in?access_token=optionsecret',
      contentSecurityPolicy: {
        reportTo: 'https://report.example.com/csp?key=reportsecret',
        directives: { 'img-src': ['ignored-option-value'] }
      },
      debug: true
    })(fetchEvent(), async () => new Response());

    const entry = log.mock.calls
      .map((call) => call.join(' '))
      .find((line) => line.startsWith('  options '));
    expect(entry).toBeDefined();
    expect(entry).not.toContain('optionsecret');
    expect(entry).not.toContain('reportsecret');
    expect(entry).not.toContain('ignored-option-value');
    expect(entry).toContain('"apiVersion": "v1"');
    expect(entry).toContain(
      '"signInUrl": "https://accounts.example.com/sign-in?access_token=…"'
    );
    expect(entry).toContain(
      '"reportTo": "https://report.example.com/csp?key=…"'
    );
  });

  it('cuts a bare Authorization token whole, and a ticket nested in a redirect_url', async () => {
    const nested = new URL('https://app.example.com/sign-in');
    nested.searchParams.set(
      'redirect_url',
      'https://app.example.com/accept?__clerk_ticket=tkt_nestedticket'
    );
    backend.authenticateRequest.mockResolvedValue(requestState());

    await clerkMiddleware({ ...options, debug: true })(
      fetchEvent(nested.toString(), {
        headers: {
          authorization: 'ak_bare_opaque_api_key',
          referer: nested.toString()
        }
      }),
      async () => new Response()
    );

    const output = log.mock.calls.map((call) => call.join(' ')).join('\n');
    expect(output).not.toContain('ak_bare_opaque_api_key');
    expect(output).not.toContain('tkt_nestedticket');
    expect(output).toContain('"authorization": "…"');
    expect(output).toContain('https://app.example.com/sign-in?redirect_url=…');
  });

  it("cuts Clerk's tokens out of a handshake redirect's Location", async () => {
    const headers = new Headers();
    const back = new URL('http://localhost:3000/dashboard');
    back.searchParams.set('__clerk_handshake', 'eyJnestedhandshake');
    const handshake = new URL('https://clerk.example.com/v1/client/handshake');
    handshake.searchParams.set('redirect_url', back.toString());
    handshake.searchParams.set('__clerk_db_jwt', 'dvb_handshakedevbrowser');
    headers.set('location', handshake.toString());
    backend.authenticateRequest.mockResolvedValue(
      requestState(headers, { status: 'handshake' })
    );

    const response = (await clerkMiddleware({ ...options, debug: true })(
      fetchEvent(),
      async () => new Response()
    )) as Response;

    // The redirect itself is untouched.
    expect(response.headers.get('location')).toBe(handshake.toString());
    const output = log.mock.calls.map((call) => call.join(' ')).join('\n');
    expect(output).not.toContain('dvb_handshakedevbrowser');
    expect(output).not.toContain('eyJnestedhandshake');
    expect(output).toContain('clerk.example.com/v1/client/handshake');
  });

  it('logs nothing without it', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());

    await clerkMiddleware(options)(fetchEvent(), async () => new Response());

    // Solid warns about the missing request event this test runs without.
    const output = log.mock.calls.map((call) => call.join(' ')).join('\n');
    expect(output).not.toContain('[clerk debug');
  });

  it('still logs what it has when authenticating fails', async () => {
    backend.authenticateRequest.mockRejectedValue(new Error('network down'));

    await expect(
      clerkMiddleware({ ...options, debug: true })(
        fetchEvent(),
        async () => new Response()
      )
    ).rejects.toThrow('network down');

    const output = log.mock.calls.map((call) => call.join(' ')).join('\n');
    expect(output).toContain('[clerk debug start: clerkMiddleware]');
    expect(output).toContain('options');
  });
});

describe('the handshake redirect on Netlify', () => {
  it('busts the cache of a redirect back to the app on a development instance', async () => {
    vi.stubEnv('NETLIFY', 'true');
    const headers = new Headers();
    headers.set('location', 'http://localhost:3000/dashboard');
    backend.authenticateRequest.mockResolvedValue(
      requestState(headers, { status: 'handshake' })
    );

    const response = (await clerkMiddleware(options)(
      fetchEvent(),
      async () => new Response()
    )) as Response;

    expect(response.status).toBe(307);
    const location = new URL(response.headers.get('location')!);
    expect(location.pathname).toBe('/dashboard');
    expect(location.searchParams.get('__clerk_netlify_cache_bust')).toMatch(
      /^\d+$/
    );
  });

  it('leaves the redirect alone elsewhere', async () => {
    const headers = new Headers();
    headers.set('location', 'http://localhost:3000/dashboard');
    backend.authenticateRequest.mockResolvedValue(
      requestState(headers, { status: 'handshake' })
    );

    const response = (await clerkMiddleware(options)(
      fetchEvent(),
      async () => new Response()
    )) as Response;

    expect(response.headers.get('location')).toBe(
      'http://localhost:3000/dashboard'
    );
  });
});
