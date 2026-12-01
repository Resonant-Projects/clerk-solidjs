import {
  OAuthTokenExchangeError,
  TokenVerificationError
} from '@clerk/backend/errors';
import { expectTypeOf } from 'expect-type';
import { describe, expect, it, vi } from 'vitest';
import type { Session, User } from '../index';
import { clerkClient, createClerkClient, verifyToken } from '../index';

// clerkClient() and createClerkClient() hand back @clerk/backend's client, so
// Backend API methods Clerk adds reach SolidStart apps without changes here.
// These pin the ones @clerk/backend 3.28.0, 3.29.0, 3.30.0, 3.32.0 and
// 3.33.0 added.
describe('Backend API methods on clerkClient()', () => {
  const client = clerkClient({ secretKey: 'sk_test_fake' });

  it('is the @clerk/backend client', () => {
    expectTypeOf(client).toEqualTypeOf<ReturnType<typeof createClerkClient>>();
  });

  it.each([
    ['sessions', 'updateSession'],
    ['users', 'mergeUser'],
    ['users', 'getUserList'],
    ['users', 'getUserListWithoutCount'],
    ['users', 'searchUsers'],
    ['artifacts', 'getPoppyJson'],
    ['oauthApplications', '__experimental_exchangeToken'],
    ['organizations', 'updateOrganization']
  ] as const)('has %s.%s()', (api, method) => {
    const endpoint = client[api] as unknown as Record<string, unknown>;
    expect(endpoint[method]).toBeTypeOf('function');
  });

  it('types the new methods and parameters', () => {
    expectTypeOf(client.sessions.updateSession).parameters.toEqualTypeOf<
      [sessionId: string, params: { expireAt: Date }]
    >();
    expectTypeOf(client.sessions.updateSession).returns.toEqualTypeOf<
      Promise<Session>
    >();
    expectTypeOf<Parameters<typeof client.users.mergeUser>>().toExtend<
      [userId: string, params: { fromUserId: string; dryRun?: boolean }]
    >();
    expectTypeOf(client.users.mergeUser).returns.toEqualTypeOf<
      Promise<{ user: User; deletedUser: User }>
    >();
    expectTypeOf(client.artifacts.getPoppyJson).returns.toEqualTypeOf<
      Promise<unknown>
    >();
    expectTypeOf<Parameters<typeof client.users.getUserList>[0]>().toExtend<
      { startingAfter?: string } | undefined
    >();
    // 3.32.0: a page of users without the count, and a cursor search.
    expectTypeOf(client.users.getUserListWithoutCount).returns.toEqualTypeOf<
      Promise<{ data: User[] }>
    >();
    expectTypeOf<Awaited<ReturnType<typeof client.users.searchUsers>>>()
      .toHaveProperty('cursor')
      .toHaveProperty('startingAfter')
      .toEqualTypeOf<string | null>();
    // 3.33.0: forget the user's devices when revoking or changing password.
    // toExtend allows extra properties, so pin the property itself as well.
    expectTypeOf<
      NonNullable<Parameters<typeof client.sessions.revokeSession>[1]>
    >()
      .toHaveProperty('resetDeviceTrust')
      .toEqualTypeOf<boolean | undefined>();
    expectTypeOf<NonNullable<Parameters<typeof client.users.updateUser>[1]>>()
      .toHaveProperty('resetDeviceTrust')
      .toEqualTypeOf<boolean | undefined>();
    expectTypeOf({ resetDeviceTrust: true }).toExtend<
      NonNullable<Parameters<typeof client.sessions.revokeSession>[1]>
    >();
    expectTypeOf({
      password: 'new-password',
      signOutOfOtherSessions: true,
      resetDeviceTrust: true
    }).toExtend<Parameters<typeof client.users.updateUser>[1]>();
    expectTypeOf({
      selfServeSsoEnabled: true,
      selfServeDirectorySyncEnabled: false
    }).toExtend<
      Parameters<typeof client.organizations.updateOrganization>[1]
    >();
  });
});

// @clerk/backend 3.30.0: an experimental OAuth 2.0 Token Exchange (RFC 8693)
// for an OAuth application. It checks its inputs before sending anything.
describe('clerkClient().oauthApplications.__experimental_exchangeToken()', () => {
  const client = clerkClient({ secretKey: 'sk_test_fake' });
  const params = {
    publishableKey: 'pk_test_Y2xlcmsuZXhhbXBsZS5jb20k',
    clientId: 'client_1',
    clientSecret: 'secret_1',
    subjectToken: 'oat_1'
  };

  it('rejects an invalid resource with invalid_request, without a request', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    try {
      const exchange = client.oauthApplications.__experimental_exchangeToken({
        ...params,
        resource: 'https://api.example.com/#fragment'
      });
      await expect(exchange).rejects.toBeInstanceOf(OAuthTokenExchangeError);
      await expect(exchange).rejects.toMatchObject({
        code: 'invalid_request'
      });
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('types the access token result', () => {
    expectTypeOf(
      client.oauthApplications.__experimental_exchangeToken
    ).returns.resolves.toMatchObjectType<{
      accessToken: string;
      tokenType: string;
      expiresIn?: number;
    }>();
  });
});

// @clerk/backend 3.33.1: a token whose header or payload is JSON but not an
// object is an invalid token. clerkMiddleware() passes acceptsToken: 'any'.
describe('a token whose header or payload is not a JSON object', () => {
  const publishableKey = 'pk_test_Y2xlcmsuZXhhbXBsZS5jb20k';
  const secretKey = 'sk_test_fake';
  const b64 = (json: string) => Buffer.from(json).toString('base64url');
  const tokens = [
    ['a null header', `${b64('null')}.${b64('{}')}.sig`],
    ['a string header', `${b64('"x"')}.${b64('{}')}.sig`],
    [
      'an array payload',
      `${b64('{"alg":"RS256","kid":"k"}')}.${b64('[1]')}.sig`
    ]
  ] as const;

  it.each(tokens)(
    'signs out a request with %s as token-invalid, without a request',
    async (_, token) => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      try {
        const client = clerkClient({ secretKey, publishableKey });
        const state = await client.authenticateRequest(
          new Request('https://example.com/', {
            headers: { authorization: `Bearer ${token}` }
          }),
          { secretKey, publishableKey, acceptsToken: 'any' }
        );
        expect(state.status).toBe('signed-out');
        expect(state.reason).toBe('token-invalid');
        expect(fetchSpy).not.toHaveBeenCalled();
      } finally {
        fetchSpy.mockRestore();
      }
    }
  );

  it.each(tokens)(
    'makes verifyToken() reject %s with TokenVerificationError',
    async (_, token) => {
      const verify = verifyToken(token, { secretKey });
      await expect(verify).rejects.toBeInstanceOf(TokenVerificationError);
      await expect(verify).rejects.toMatchObject({ reason: 'token-invalid' });
    }
  );
});
