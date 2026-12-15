import { createSSRResponse, getRequestEvent } from '@solidjs/web';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEST_PUBLISHABLE_KEY } from '../../../__tests__/helpers/fake-clerk-js';

const backend = vi.hoisted(() => ({ authenticateRequest: vi.fn() }));

vi.mock('@clerk/backend', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@clerk/backend')>()),
  createClerkClient: () => ({
    authenticateRequest: backend.authenticateRequest
  })
}));

import { clerkMiddleware } from '../middleware';
import type { ClerkRequestEvent } from '../types';
import { startHandler } from './request';

const clerkHeaders = () => {
  const headers = new Headers();
  headers.append('set-cookie', '__session=a; Path=/');
  headers.append('set-cookie', '__client_uat=0; Path=/');
  headers.set('x-clerk-auth-status', 'signed-out');
  return headers;
};

const signedOut = () => ({
  status: 'signed-out',
  headers: clerkHeaders(),
  isSignedIn: false,
  publishableKey: TEST_PUBLISHABLE_KEY,
  proxyUrl: '',
  domain: '',
  isSatellite: false,
  signInUrl: '',
  signUpUrl: '',
  afterSignInUrl: '',
  afterSignUpUrl: '',
  reason: 'session-token-and-uat-missing',
  message: '',
  toAuth: () => ({
    sessionId: null,
    userId: null,
    sessionClaims: null,
    sessionStatus: null,
    isAuthenticated: false,
    tokenType: 'session_token'
  })
});

const options = {
  publishableKey: TEST_PUBLISHABLE_KEY,
  secretKey: 'sk_test_123'
};

afterEach(() => {
  backend.authenticateRequest.mockReset();
});

const outcomes: [string, () => Response | Promise<Response>, number][] = [
  ['a Response', () => new Response('ok'), 200],
  ['a 4xx Response', () => new Response('no', { status: 403 }), 403],
  [
    'a redirect',
    () => Response.redirect('http://localhost:3000/elsewhere', 302),
    302
  ],
  [
    'a rendered document',
    () => createSSRResponse('<html></html>', getRequestEvent()),
    200
  ],
  [
    'a thrown response',
    () => {
      // eslint-disable-next-line @typescript-eslint/only-throw-error -- Solid accepts a thrown Response.
      throw new Response(null, { status: 401 });
    },
    401
  ],
  ['an error response', () => new Response(null, { status: 409 }), 409],
  ['a not-found response', () => new Response(null, { status: 404 }), 404],
  [
    'an unexpected error',
    () => {
      throw new Error('route failed');
    },
    500
  ]
];

describe('clerkMiddleware in the start-mode request pipeline', () => {
  it.each(outcomes)(
    'adds Clerk headers exactly once to %s',
    async (_name, route, status) => {
      backend.authenticateRequest.mockResolvedValue(signedOut());
      const handle = startHandler(clerkMiddleware(options), route);
      const response = await handle(
        new Request('http://localhost:3000/api/thing')
      );

      expect(response.status).toBe(status);
      expect(response.headers.get('x-clerk-auth-status')).toBe('signed-out');
      expect(response.headers.getSetCookie()).toEqual([
        '__session=a; Path=/',
        '__client_uat=0; Path=/'
      ]);
    }
  );
});

describe("clerkMiddleware's Content-Security-Policy", () => {
  const ROUTE_POLICY = "default-src 'none'";
  // The route stages its own policy the way an app would, on event.response.
  const stagesPolicy = (result: () => Response | Promise<Response>) => () => {
    (getRequestEvent() as ClerkRequestEvent).response.headers.set(
      'content-security-policy',
      ROUTE_POLICY
    );
    return result();
  };

  it.each([
    ['a Response', () => new Response('page')],
    ['a 4xx Response', () => new Response('no', { status: 403 })],
    [
      'a rendered document',
      () => createSSRResponse('<html></html>', getRequestEvent())
    ]
  ])('replaces a policy the route staged, for %s', async (_name, result) => {
    backend.authenticateRequest.mockResolvedValue(signedOut());
    const handle = startHandler(
      clerkMiddleware({
        ...options,
        contentSecurityPolicy: { strict: true }
      }),
      stagesPolicy(result)
    );

    const response = await handle(new Request('http://localhost:3000/page'));

    const policy = response.headers.get('content-security-policy');
    expect(policy).not.toBe(ROUTE_POLICY);
    expect(policy).toContain('clerk.example.com');
    expect(policy).toMatch(/'nonce-[A-Za-z0-9+/]+=*'/);
  });

  it.each([
    ['staged', 'a Response', () => new Response('page')],
    [
      'staged',
      'a rendered document',
      () => createSSRResponse('<html></html>', getRequestEvent())
    ],
    [
      'on its Response',
      'a Response',
      () =>
        new Response('page', {
          headers: {
            'reporting-endpoints':
              'nel="https://nel.example.com/report", csp-endpoint="https://old.example.com/csp"'
          }
        })
    ]
  ])(
    "keeps the route's other reporting groups, %s, for %s",
    async (where, _name, result) => {
      backend.authenticateRequest.mockResolvedValue(signedOut());
      const route = () => {
        if (where === 'staged') {
          (getRequestEvent() as ClerkRequestEvent).response.headers.set(
            'reporting-endpoints',
            'nel="https://nel.example.com/report", csp-endpoint="https://old.example.com/csp"'
          );
        }
        return result();
      };
      const handle = startHandler(
        clerkMiddleware({
          ...options,
          contentSecurityPolicy: { reportTo: 'https://report.example.com/csp' }
        }),
        route
      );

      const response = await handle(new Request('http://localhost:3000/page'));

      expect(response.headers.get('reporting-endpoints')).toBe(
        'nel="https://nel.example.com/report", csp-endpoint="https://report.example.com/csp"'
      );
    }
  );
});
