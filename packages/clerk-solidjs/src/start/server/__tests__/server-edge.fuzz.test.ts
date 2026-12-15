import type { RequestMiddleware } from '@solidjs/start/middleware';
import { generateKeyPairSync, sign } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TEST_PUBLISHABLE_KEY } from '../../../__tests__/helpers/fake-clerk-js';
import {
  ALNUM,
  int,
  mulberry32,
  NOISE,
  pick,
  type Rng,
  word
} from '../../../__tests__/helpers/fuzz';
import { verifyToken } from '../index';
import { CLERK_LOCALS, clerkLocals } from '../locals';
import { clerkMiddleware } from '../middleware';

const SESSION_CATEGORY = 'cl_B7d4PD111AAA';
const { privateKey, publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048
});
const jwtKey = publicKey.export({ type: 'spki', format: 'pem' }) as string;
const b64 = (value: unknown) =>
  Buffer.from(
    typeof value === 'string' ? value : JSON.stringify(value)
  ).toString('base64url');
const now = () => Math.floor(Date.now() / 1000);

const signToken = (
  header: Record<string, unknown>,
  claims: Record<string, unknown> = {},
  hash = 'sha256'
) => {
  const t = now();
  const data = `${b64(header)}.${b64({
    iss: 'https://clerk.example.com',
    sub: 'user_test',
    sid: 'sess_test',
    iat: t,
    nbf: t - 1,
    exp: t + 60,
    ...claims
  })}`;
  return `${data}.${sign(hash, Buffer.from(data), privateKey).toString('base64url')}`;
};
const validHeader = () => ({
  alg: 'RS256',
  typ: 'JWT',
  kid: 'k',
  cat: SESSION_CATEGORY
});

const rejectsWithReason = async (promise: Promise<unknown>) => {
  const error = await promise.then(
    () => null,
    (e: unknown) => e
  );
  expect(error, 'expected a rejection').not.toBeNull();
  expect(typeof (error as { reason?: unknown }).reason).toBe('string');
  return (error as { reason: string }).reason;
};

describe('fuzzed tokens into verifyToken()', () => {
  it('verifies the unmutated baseline token', async () => {
    await expect(
      verifyToken(signToken(validHeader()), { jwtKey })
    ).resolves.toMatchObject({ sub: 'user_test' });
  });

  it('rejects structurally malformed tokens with a TokenVerificationError (300 seeds)', async () => {
    const rng = mulberry32(0xc1e4);
    const JSON_NON_OBJECTS = [
      'null',
      '1',
      '"s"',
      '[]',
      'true',
      '[{}]',
      '{',
      ''
    ];
    for (let i = 0; i < 300; i++) {
      const valid = signToken(validHeader()).split('.');
      const parts = [...valid];
      switch (int(rng, 6)) {
        case 0: // random noise in one segment
          parts[int(rng, 3)] = word(rng, 0, 40, NOISE);
          break;
        case 1: // non-object JSON header or payload
          parts[int(rng, 2)] = b64(pick(rng, JSON_NON_OBJECTS));
          break;
        case 2: // wrong segment count
          parts.length = int(rng, 2) ? 2 : 1;
          if (int(rng, 2)) parts.push('', 'x');
          break;
        case 3: // flipped signature character
          parts[2] = `${parts[2]!.slice(0, -2)}${pick(rng, ['A', 'B', '_', '-'])}${parts[2]!.slice(-1)}`;
          if (parts[2] === valid[2]) parts[2] = `${parts[2]}AA`;
          break;
        case 4: // payload swapped for a forged one, signature kept
          parts[1] = b64({ sub: `user_${word(rng, 1, 8)}`, exp: now() + 60 });
          break;
        default: {
          // Base64 `=` padding on the signature decodes to the same bytes and
          // is accepted (pinned separately), so it is only fuzzed elsewhere.
          const index = int(rng, 3);
          parts[index] += pick(
            rng,
            index === 2
              ? [' ', '\t', '%3D', '.']
              : ['=', '==', ' ', '\t', '%3D']
          );
        }
      }
      const token = parts.join('.');
      if (token === valid.join('.')) continue;
      await rejectsWithReason(verifyToken(token, { jwtKey }));
    }
  });

  it('accepts base64 `=` padding on the signature, which decodes to the same bytes', async () => {
    const token = signToken(validHeader());
    for (const pad of ['=', '==']) {
      await expect(
        verifyToken(`${token}${pad}`, { jwtKey })
      ).resolves.toMatchObject({ sub: 'user_test' });
    }
    await rejectsWithReason(verifyToken(`${token}A=`, { jwtKey }));
  });

  it('accepts only RS-family algorithms, the JWT typ and the session cat (200 seeds)', async () => {
    const rng = mulberry32(0xa19);
    const ALGS = [
      'RS256',
      'RS384',
      'RS512',
      'ES256',
      'HS256',
      'PS256',
      'none',
      'NONE',
      '',
      'rs256',
      'RS256 ',
      'RЅ256',
      0,
      null
    ];
    const TYPES = [
      'JWT',
      'jwt',
      'at+jwt',
      'application/at+jwt',
      'JOSE',
      '',
      undefined,
      word(rng, 1, 6)
    ];
    const CATS = [
      SESSION_CATEGORY,
      'cl_I7d4PD111III',
      '',
      undefined,
      'cl_b7d4pd111aaa',
      word(rng, 1, 15)
    ];
    const HASH: Record<string, string> = { RS384: 'sha384', RS512: 'sha512' };
    const outcomes = new Map<string, number>();
    for (let i = 0; i < 200; i++) {
      const alg = pick(rng, ALGS);
      const typ = pick(rng, TYPES);
      const cat = pick(rng, CATS);
      const token = signToken(
        { alg, typ, kid: 'k', cat },
        {},
        (typeof alg === 'string' && HASH[alg]) || 'sha256'
      );
      const result = await verifyToken(token, { jwtKey }).then(
        () => 'ok',
        (e: unknown) => (e as { reason?: string }).reason ?? 'no-reason'
      );
      outcomes.set(result, (outcomes.get(result) ?? 0) + 1);
      const expectOk =
        ['RS256', 'RS384', 'RS512'].includes(alg as string) &&
        (typ === 'JWT' || typ === undefined) &&
        cat === SESSION_CATEGORY;
      expect(result === 'ok', JSON.stringify({ alg, typ, cat, result })).toBe(
        expectOk
      );
    }
    expect(outcomes.has('no-reason')).toBe(false);
  });

  it('honours exp/nbf/iat boundaries with clockSkewInMs (150 seeds)', async () => {
    const rng = mulberry32(0x5eed);
    for (let i = 0; i < 150; i++) {
      const skewS = int(rng, 4) * 30; // 0, 30, 60, 90 s
      // Offsets at least 5s away from the skew boundary avoid flakes.
      const offset = (int(rng, 2) ? 1 : -1) * (5 + int(rng, 100));
      const field = pick(rng, ['exp', 'nbf'] as const);
      const t = now();
      const claims =
        field === 'exp'
          ? { exp: t - skewS + offset, nbf: t - 200, iat: t - 200 }
          : { nbf: t + skewS + offset, iat: t - 1, exp: t + 3600 };
      const shouldPass = field === 'exp' ? offset > 0 : offset < 0;
      const result = await verifyToken(signToken(validHeader(), claims), {
        jwtKey,
        clockSkewInMs: skewS * 1000
      }).then(
        () => 'ok',
        (e: unknown) => (e as { reason?: string }).reason
      );
      expect(
        result === 'ok',
        JSON.stringify({ field, skewS, offset, result })
      ).toBe(shouldPass);
    }
  });

  it('enforces authorizedParties against azp (150 seeds)', async () => {
    const rng = mulberry32(0xa2b);
    const ORIGINS = [
      'https://app.example.com',
      'https://evil.example.com',
      'https://app.example.com.evil.io',
      'http://app.example.com',
      'https://APP.example.com',
      'https://app.example.com/',
      ''
    ];
    for (let i = 0; i < 150; i++) {
      const azp = int(rng, 5) ? pick(rng, ORIGINS) : undefined;
      const parties = int(rng, 4)
        ? ORIGINS.filter(() => rng() < 0.3)
        : undefined;
      const result = await verifyToken(
        signToken(validHeader(), azp === undefined ? {} : { azp }),
        { jwtKey, authorizedParties: parties }
      ).then(
        () => 'ok',
        (e: unknown) => (e as { reason?: string }).reason
      );
      // With parties set, a token without azp fails closed.
      const expectOk = !parties?.length || (!!azp && parties.includes(azp));
      expect(result === 'ok', JSON.stringify({ azp, parties, result })).toBe(
        expectOk
      );
    }
  });
});

const LIVE_PUBLISHABLE_KEY = `pk_live_${Buffer.from('clerk.example.com$').toString('base64')}`;
const isDevHandshakeError = (error: unknown) =>
  error instanceof Error &&
  /Handshake token verification failed/.test(error.message);

const runMiddleware = async (
  url: string,
  headers: Record<string, string>,
  debug = false,
  publishableKey = TEST_PUBLISHABLE_KEY
) => {
  const event = {
    request: new Request(url, { headers }),
    response: { headers: new Headers() },
    locals: {}
  } as Parameters<RequestMiddleware>[0];
  const response = await clerkMiddleware({
    publishableKey,
    secretKey:
      publishableKey === TEST_PUBLISHABLE_KEY ? 'sk_test_fake' : 'sk_live_fake',
    jwtKey,
    debug
  })(event);
  return { event, response };
};

const fuzzRequest = (rng: Rng) => {
  const forged = signToken(validHeader()).split('.');
  forged[2] = word(rng, 10, 40, `${ALNUM}-_`);
  const garbage = [
    forged.join('.'),
    word(rng, 0, 60, NOISE),
    `eyJ${word(rng, 8, 30, `${ALNUM}-_`)}.${word(rng, 8, 30)}.${word(rng, 8, 30)}`,
    signToken({ ...validHeader(), alg: 'none' })
      .split('.')
      .slice(0, 2)
      .join('.') + '.',
    signToken(validHeader(), { exp: now() - 3600 })
  ];
  // Header values are bytes: no control characters or code points over 0xFF.
  const token = Array.from(pick(rng, garbage))
    .filter((char) => char >= ' ' && char <= 'ÿ')
    .join('');
  const headers: Record<string, string> = {};
  const scheme = pick(rng, [
    'Bearer ',
    'bearer ',
    'Basic ',
    'Token ',
    '',
    'Bearer  '
  ]);
  if (int(rng, 3)) headers.authorization = `${scheme}${token}`;
  if (int(rng, 2)) {
    const name = pick(rng, [
      '__session',
      '__session_abc',
      '__client_uat',
      '__clerk_db_jwt',
      word(rng, 1, 10)
    ]);
    headers.cookie = `${name}=${encodeURIComponent(token)}; other=${word(rng, 0, 8)}`;
  }
  if (int(rng, 2))
    headers['sec-fetch-dest'] = pick(rng, ['document', 'empty', 'iframe']);
  const path = word(rng, 0, 20, `${ALNUM}-_./%~`).replace(
    /%(?![0-9a-f]{2})/gi,
    ''
  );
  const query = int(rng, 2)
    ? `?${pick(rng, ['__clerk_handshake', '__clerk_db_jwt', 'redirect_url', 'q'])}=${encodeURIComponent(word(rng, 0, 20, NOISE))}`
    : '';
  return { url: `https://app.example.com/${path}${query}`, headers, token };
};

describe('fuzzed requests into clerkMiddleware()', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ['development', TEST_PUBLISHABLE_KEY],
    ['production', LIVE_PUBLISHABLE_KEY]
  ])(
    'fails closed to signed-out on a %s instance (250 seeds)',
    async (instance, key) => {
      const rng = mulberry32(0x3d1e);
      const seen = { thrown: 0, redirected: 0, signedOut: 0 };
      for (let i = 0; i < 250; i++) {
        const { url, headers } = fuzzRequest(rng);
        const context = JSON.stringify({ instance, url, headers });
        const result = await runMiddleware(url, headers, false, key).catch(
          (error: unknown) => error
        );
        if (!('event' in (result as object))) {
          // @clerk/backend throws on a malformed handshake token in development
          // only, so the developer sees it; the request never authenticates.
          expect(instance, context).toBe('development');
          expect(url, context).toContain('__clerk_handshake=');
          expect(isDevHandshakeError(result), String(result)).toBe(true);
          seen.thrown++;
          continue;
        }
        const { event, response } = result as Awaited<
          ReturnType<typeof runMiddleware>
        >;
        if (response instanceof Response) {
          // A handshake: a redirect to Clerk, never an authenticated page.
          expect(response.status, context).toBe(307);
          expect(event.locals.auth, context).toBeUndefined();
          seen.redirected++;
          continue;
        }
        expect(event.locals.auth, context).toMatchObject({
          isAuthenticated: false,
          userId: null,
          sessionId: null
        });
        const state = clerkLocals(event.locals)[CLERK_LOCALS]!.requestState;
        expect(state.status, context).toBe('signed-out');
        seen.signedOut++;
      }
      // Every branch is exercised: signed-out, handshake redirect, and (in
      // development only) the thrown handshake error.
      expect(seen.signedOut).toBeGreaterThan(100);
      expect(seen.redirected).toBeGreaterThan(0);
      expect(seen.thrown > 0).toBe(instance === 'development');
    }
  );

  it('never logs a token, cookie value or Clerk query value with debug on (120 seeds)', async () => {
    const rng = mulberry32(0xdeb6);
    for (let i = 0; i < 120; i++) {
      const marker = `Zq${word(rng, 12, 20)}`;
      const headers: Record<string, string> = {
        authorization: `${pick(rng, ['Bearer ', 'Basic ', ''])}xxxxxxx${marker}`,
        cookie: `__session=${marker}; ${word(rng, 1, 6)}=${marker}`,
        'x-custom-token': marker,
        referer: `https://ref.example.com/p?t=${marker}#${marker}`
      };
      const url = `https://app.example.com/${word(rng, 0, 8)}?${pick(rng, ['__clerk_handshake', '__clerk_db_jwt', '__dev_session', 'redirect_url', 'q'])}=${marker}#${marker}`;
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      // A dev handshake error still commits the log, in `finally`.
      await runMiddleware(url, headers, true).catch((error: unknown) => {
        expect(isDevHandshakeError(error), String(error)).toBe(true);
      });
      const output = log.mock.calls.map((call) => call.join(' ')).join('\n');
      log.mockRestore();
      expect(output).toContain('[clerk debug start: clerkMiddleware]');
      expect(output, `seed ${i}`).not.toContain(marker);
      expect(output).not.toContain('sk_test_fake');
    }
  });
});
