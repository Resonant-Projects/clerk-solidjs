import { afterEach, describe, expect, it, vi } from 'vitest';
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

import type {
  ContentSecurityPolicyDirective,
  ContentSecurityPolicyOptions,
  FrontendApiProxyOptions
} from '../index';
import { clerkMiddleware } from '../middleware';
import { requestEvent as fetchEvent, runStartMiddleware } from './request';

const SECRET_KEY = 'sk_test_fakesecretvalue';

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

/** The sources of one CSP directive. */
const directive = (policy: string | null, name: string) =>
  (policy ?? '')
    .split('; ')
    .find((part) => part.startsWith(`${name} `))
    ?.split(' ')
    .slice(1) ?? [];

afterEach(() => {
  backend.authenticateRequest.mockReset();
  backend.proxy.mockReset();
  backend.clientOptions.length = 0;
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('frontendApiProxy', () => {
  it('sends a Frontend API request to Clerk without authenticating or running the route', async () => {
    backend.proxy.mockResolvedValue(new Response('{"client":{}}'));
    const next = vi.fn();
    const event = fetchEvent('http://localhost:3000/__clerk/v1/client', {
      method: 'POST',
      body: 'a=1'
    });

    const response = (await runStartMiddleware(
      clerkMiddleware({ ...options, frontendApiProxy: { enabled: true } }),
      event,
      next
    )) as Response;

    expect(await response.text()).toBe('{"client":{}}');
    expect(backend.proxy).toHaveBeenCalledWith(event.request, {
      proxyPath: '/__clerk',
      publishableKey: TEST_PUBLISHABLE_KEY,
      secretKey: SECRET_KEY
    });
    // The body is still there for the proxy to forward.
    expect(event.request.bodyUsed).toBe(false);
    expect(backend.authenticateRequest).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('proxies at a custom path', async () => {
    backend.proxy.mockResolvedValue(new Response('ok'));
    const response = await clerkMiddleware({
      ...options,
      frontendApiProxy: { enabled: true, path: '/clerk-fapi' }
    })(
      fetchEvent('http://localhost:3000/clerk-fapi/v1/environment'),
      async () => new Response()
    );

    expect(await (response as Response).text()).toBe('ok');
    expect(backend.proxy.mock.calls[0][1].proxyPath).toBe('/clerk-fapi');
  });

  it("makes the proxy the browser's proxy URL, unless a proxyUrl is passed", async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    await clerkMiddleware({ ...options, frontendApiProxy: { enabled: true } })(
      fetchEvent('http://localhost:3000/dashboard'),
      async () => new Response()
    );
    expect(backend.authenticateRequest.mock.calls[0][1].proxyUrl).toBe(
      'http://localhost:3000/__clerk'
    );
    expect(backend.clientOptions.at(-1)?.proxyUrl).toBe(
      'http://localhost:3000/__clerk'
    );

    await clerkMiddleware({
      ...options,
      proxyUrl: 'https://proxy.example.com/clerk',
      frontendApiProxy: { enabled: true }
    })(
      fetchEvent('http://localhost:3000/dashboard'),
      async () => new Response()
    );
    expect(backend.authenticateRequest.mock.calls[1][1].proxyUrl).toBe(
      'https://proxy.example.com/clerk'
    );
  });

  it('uses the public origin behind a reverse proxy', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    await clerkMiddleware({ ...options, frontendApiProxy: { enabled: true } })(
      fetchEvent('http://127.0.0.1:3000/', {
        headers: {
          'x-forwarded-host': 'app.example.com',
          'x-forwarded-proto': 'https'
        }
      }),
      async () => new Response()
    );
    expect(backend.authenticateRequest.mock.calls[0][1].proxyUrl).toBe(
      'https://app.example.com/__clerk'
    );
  });

  it('decides per request with a function, and does nothing when it says no', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const enabled = vi.fn((url: URL) => url.hostname !== 'localhost');
    const event = fetchEvent('http://localhost:3000/__clerk/v1/client');

    await clerkMiddleware({ ...options, frontendApiProxy: { enabled } })(
      event,
      async () => new Response()
    );

    expect(enabled).toHaveBeenCalledWith(expect.any(URL));
    expect(backend.proxy).not.toHaveBeenCalled();
    expect(backend.authenticateRequest).toHaveBeenCalled();
    expect(backend.authenticateRequest.mock.calls[0][1].proxyUrl).toBe('');
  });

  it('is not passed to authenticateRequest', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    await clerkMiddleware({
      ...options,
      debug: false,
      frontendApiProxy: { enabled: false },
      contentSecurityPolicy: {}
    })(fetchEvent(), async () => new Response());
    const passed = backend.authenticateRequest.mock.calls[0][1];
    expect(passed).not.toHaveProperty('frontendApiProxy');
    expect(passed).not.toHaveProperty('contentSecurityPolicy');
    expect(passed).not.toHaveProperty('debug');
    expect(passed).not.toHaveProperty('middlewareOptions');
  });
});

describe('contentSecurityPolicy', () => {
  it("sets a policy that allows the instance's Frontend API", async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const event = fetchEvent();

    const response = await clerkMiddleware({
      ...options,
      contentSecurityPolicy: {}
    })(event, async () => new Response());

    const policy = response.headers.get('content-security-policy');
    expect(directive(policy, 'connect-src')).toEqual(
      expect.arrayContaining(["'self'", 'clerk.example.com'])
    );
    expect(directive(policy, 'script-src')).toEqual(
      expect.arrayContaining(["'self'", 'https:', "'unsafe-inline'"])
    );
    expect(directive(policy, 'script-src')).not.toContain("'strict-dynamic'");
    // Clerk's UI uses data: SVGs.
    expect(directive(policy, 'img-src')).toContain('data:');
    expect(event.locals.clerkNonce).toBeUndefined();
  });

  it("allows the proxy's origin, including one on another origin", async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const crossOrigin = fetchEvent();
    const crossOriginResponse = await clerkMiddleware({
      ...options,
      proxyUrl: 'https://proxy.example.com/clerk',
      contentSecurityPolicy: {}
    })(crossOrigin, async () => new Response());
    expect(
      directive(
        crossOriginResponse.headers.get('content-security-policy'),
        'connect-src'
      )
    ).toEqual(
      expect.arrayContaining(['clerk.example.com', 'https://proxy.example.com'])
    );

    const sameOrigin = fetchEvent();
    const response = await clerkMiddleware({
      ...options,
      frontendApiProxy: { enabled: true },
      contentSecurityPolicy: {}
    })(sameOrigin, async () => new Response());
    expect(
      directive(response.headers.get('content-security-policy'), 'connect-src')
    ).toContain('http://localhost:3000');
  });

  it('puts a new nonce in locals and the policy in strict mode', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const first = fetchEvent();
    const second = fetchEvent();
    const middleware = clerkMiddleware({
      ...options,
      contentSecurityPolicy: { strict: true }
    });

    const response = await middleware(first, async () => new Response());
    await middleware(second, async () => new Response());

    const nonce = first.locals.clerkNonce;
    expect(nonce).toMatch(/^[A-Za-z0-9+/]{22}==$/);
    expect(second.locals.clerkNonce).not.toBe(nonce);
    expect(first.nonce).toBe(nonce);
    const scripts = directive(
      response.headers.get('content-security-policy'),
      'script-src'
    );
    expect(scripts).toEqual(
      expect.arrayContaining(["'strict-dynamic'", `'nonce-${nonce}'`])
    );
    expect(scripts).not.toContain('https:');
    expect(scripts).not.toContain('http:');
  });

  it('merges your directives, and lets none replace one', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const event = fetchEvent();

    const response = await clerkMiddleware({
      ...options,
      contentSecurityPolicy: {
        directives: {
          'img-src': ['https://cdn.example.com'],
          'frame-src': ['none'],
          'upgrade-insecure-requests': []
        }
      }
    })(event, async () => new Response());

    const policy = response.headers.get('content-security-policy');
    expect(directive(policy, 'img-src')).toEqual([
      "'self'",
      'https://img.clerk.com',
      'data:',
      'https://cdn.example.com'
    ]);
    expect(directive(policy, 'frame-src')).toEqual(["'none'"]);
    expect(policy).toContain('upgrade-insecure-requests');
  });

  it('reports only, to a reporting endpoint, when asked', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const event = fetchEvent();

    const response = await clerkMiddleware({
      ...options,
      contentSecurityPolicy: {
        reportOnly: true,
        reportTo: 'https://example.com/csp'
      }
    })(event, async () => new Response());

    const headers = response.headers as Headers;
    expect(headers.get('content-security-policy')).toBeNull();
    expect(headers.get('content-security-policy-report-only')).toContain(
      'report-to csp-endpoint'
    );
    expect(headers.get('reporting-endpoints')).toBe(
      'csp-endpoint="https://example.com/csp"'
    );
  });

  it('quotes the keywords of every directive, including those only one directive takes', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const event = fetchEvent();

    const response = await clerkMiddleware({
      ...options,
      contentSecurityPolicy: {
        directives: {
          'script-src': ['wasm-unsafe-eval', 'report-sample'],
          'require-trusted-types-for': ['script'],
          // Policy and group names stay bare, even when they spell a keyword
          // of a source list.
          'trusted-types': ['appPolicy', 'report-sample', 'allow-duplicates'],
          'report-to': ['wasm-unsafe-eval'],
          // Elsewhere, `script` is a host.
          'connect-src': ['script']
        }
      }
    })(event, async () => new Response());

    const policy = response.headers.get('content-security-policy');
    expect(directive(policy, 'script-src')).toEqual(
      expect.arrayContaining(["'wasm-unsafe-eval'", "'report-sample'"])
    );
    expect(directive(policy, 'require-trusted-types-for')).toEqual([
      "'script'"
    ]);
    expect(directive(policy, 'trusted-types')).toEqual([
      'appPolicy',
      'report-sample',
      "'allow-duplicates'"
    ]);
    expect(directive(policy, 'report-to')).toEqual(['wasm-unsafe-eval']);
    expect(directive(policy, 'connect-src')).toContain('script');
  });

  it("quotes every keyword of CSP3's keyword-source in a source list", async () => {
    // CSP3's keyword-source grammar, plus the Speculation Rules keyword.
    const keywords = [
      'self',
      'unsafe-inline',
      'unsafe-eval',
      'strict-dynamic',
      'unsafe-hashes',
      'report-sample',
      'unsafe-allow-redirects',
      'wasm-unsafe-eval',
      'trusted-types-eval',
      'report-sha256',
      'report-sha384',
      'report-sha512',
      'unsafe-webtransport-hashes',
      'inline-speculation-rules'
    ];
    backend.authenticateRequest.mockResolvedValue(requestState());
    const event = fetchEvent();

    const response = await clerkMiddleware({
      ...options,
      contentSecurityPolicy: { directives: { 'script-src': keywords } }
    })(event, async () => new Response());

    const policy = response.headers.get('content-security-policy');
    const scriptSrc = directive(policy, 'script-src');
    expect(scriptSrc).toEqual(
      expect.arrayContaining(keywords.map((keyword) => `'${keyword}'`))
    );
    for (const keyword of keywords) expect(scriptSrc).not.toContain(keyword);
  });

  it('matches keywords in any case, but not trusted-types policy names', async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const event = fetchEvent();

    const response = await clerkMiddleware({
      ...options,
      contentSecurityPolicy: {
        directives: {
          'script-src': [
            'WASM-UNSAFE-EVAL',
            "'Unsafe-Hashes'",
            "'sha256-AbC='"
          ],
          'object-src': ['NONE'],
          'require-trusted-types-for': ['SCRIPT'],
          // Policy names are case-sensitive.
          'trusted-types': ['NONE', 'Allow-Duplicates']
        }
      }
    })(event, async () => new Response());

    const policy = response.headers.get('content-security-policy');
    expect(directive(policy, 'script-src')).toEqual(
      expect.arrayContaining([
        "'wasm-unsafe-eval'",
        "'unsafe-hashes'",
        "'sha256-AbC='"
      ])
    );
    expect(directive(policy, 'script-src')).not.toContain('WASM-UNSAFE-EVAL');
    expect(directive(policy, 'object-src')).toEqual(["'none'"]);
    expect(directive(policy, 'require-trusted-types-for')).toEqual([
      "'script'"
    ]);
    expect(directive(policy, 'trusted-types')).toEqual([
      'NONE',
      'Allow-Duplicates'
    ]);
  });

  it("has one report-to directive, Clerk's group, with reportTo and a report-to directive", async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const event = fetchEvent();

    const response = await clerkMiddleware({
      ...options,
      contentSecurityPolicy: {
        directives: { 'report-to': ['app-group'] },
        reportTo: 'https://example.com/csp'
      }
    })(event, async () => new Response());

    const policy = response.headers.get('content-security-policy');
    // Browsers ignore every report-to directive after the first.
    expect(policy?.match(/(^|;\s*)report-to\s/g)).toHaveLength(1);
    expect(directive(policy, 'report-to')).toEqual(['csp-endpoint']);
  });

  it("replaces the route's own policy rather than adding a second", async () => {
    backend.authenticateRequest.mockResolvedValue(requestState());
    const response = (await runStartMiddleware(
      clerkMiddleware({ ...options, contentSecurityPolicy: {} }),
      fetchEvent(),
      () =>
        new Response('page', {
          headers: { 'content-security-policy': "default-src 'none'" }
        })
    )) as Response;

    const policy = response.headers.get('content-security-policy');
    expect(policy).not.toContain("default-src 'none'");
    expect(directive(policy, 'connect-src')).toContain('clerk.example.com');
  });
});

it('exports the option types from the server entry', () => {
  // tsc fails here if ../index stops exporting them.
  const directive: ContentSecurityPolicyDirective = 'img-src';
  const policy: ContentSecurityPolicyOptions = {
    strict: true,
    directives: { [directive]: ['https://images.example.com'] }
  };
  const proxy: FrontendApiProxyOptions = { enabled: true };
  expect(
    clerkMiddleware({
      ...options,
      contentSecurityPolicy: policy,
      frontendApiProxy: proxy
    })
  ).toBeTypeOf('function');
});
