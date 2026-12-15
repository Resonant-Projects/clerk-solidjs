import { TokenVerificationError } from '@clerk/backend/errors';
import { expectTypeOf } from 'expect-type';
import { generateKeyPairSync, sign } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { clerkClient, verifyToken } from '../index';

const PUBLISHABLE_KEY = 'pk_test_Y2xlcmsuZXhhbXBsZS5jb20k';
const SECRET_KEY = 'sk_test_fakesecretvalue';
const SESSION_TOKEN_CATEGORY = 'cl_B7d4PD111AAA';

const base64url = (value: string | Buffer) =>
  Buffer.from(value).toString('base64url');

const makeRsaKeyPair = () =>
  generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  });

const makeEcKeyPair = () =>
  generateKeyPairSync('ec', {
    namedCurve: 'prime256v1',
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' }
  });

const signJwt = (
  header: Record<string, unknown>,
  payload: Record<string, unknown>,
  privateKey: string,
  nodeAlg: 'RSA-SHA256' | 'RSA-SHA384' | 'RSA-SHA512' | 'SHA256',
  dsaEncoding?: 'ieee-p1363'
) => {
  const signingInput = `${base64url(JSON.stringify(header))}.${base64url(
    JSON.stringify(payload)
  )}`;
  const signature = sign(
    nodeAlg,
    Buffer.from(signingInput),
    dsaEncoding ? { key: privateKey, dsaEncoding } : privateKey
  );
  return `${signingInput}.${base64url(signature)}`;
};

const sessionClaims = () => {
  const now = Math.floor(Date.now() / 1000);
  return {
    sub: 'user_123',
    sid: 'sess_123',
    iss: 'https://clerk.example.com',
    iat: now - 10,
    nbf: now - 10,
    exp: now + 300,
    v: 2
  };
};

const primaryRsa = makeRsaKeyPair();
const otherRsa = makeRsaKeyPair();
const ecPair = makeEcKeyPair();

afterEach(() => {
  vi.restoreAllMocks();
});

describe('jwtKey no-JWKS-fallback behavior', () => {
  it('accepts the second key during signing key rotation', async () => {
    const token = signJwt(
      { alg: 'RS256', typ: 'JWT', kid: 'kid_2', cat: SESSION_TOKEN_CATEGORY },
      sessionClaims(),
      otherRsa.privateKey,
      'RSA-SHA256'
    );
    const keys = [primaryRsa.publicKey, otherRsa.publicKey];
    for (const jwtKey of [keys, keys.join(',')]) {
      await expect(verifyToken(token, { jwtKey })).resolves.toMatchObject({
        sub: 'user_123'
      });
    }
  });

  it('verifies a matching RS256 token networklessly without calling fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const token = signJwt(
      { alg: 'RS256', typ: 'JWT', kid: 'kid_1', cat: SESSION_TOKEN_CATEGORY },
      sessionClaims(),
      primaryRsa.privateKey,
      'RSA-SHA256'
    );

    const payload = await verifyToken(token, {
      jwtKey: primaryRsa.publicKey,
      secretKey: SECRET_KEY
    });

    expect(payload.sub).toBe('user_123');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects a token signed with a different RSA key without falling back to JWKS fetch', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const token = signJwt(
      {
        alg: 'RS256',
        typ: 'JWT',
        kid: 'kid_other',
        cat: SESSION_TOKEN_CATEGORY
      },
      sessionClaims(),
      otherRsa.privateKey,
      'RSA-SHA256'
    );

    await expect(
      verifyToken(token, {
        jwtKey: primaryRsa.publicKey,
        secretKey: SECRET_KEY
      })
    ).rejects.toBeInstanceOf(TokenVerificationError);
    expect(fetchSpy).not.toHaveBeenCalled();

    const client = clerkClient({
      secretKey: SECRET_KEY,
      publishableKey: PUBLISHABLE_KEY,
      jwtKey: primaryRsa.publicKey
    });
    const state = await client.authenticateRequest(
      new Request('https://example.com/', {
        headers: { authorization: `Bearer ${token}` }
      })
    );

    expect(state.status).toBe('signed-out');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('rejects an ES256 token when jwtKey and secretKey are both set, without fetching JWKS', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const token = signJwt(
      { alg: 'ES256', typ: 'JWT', kid: 'kid_ec', cat: SESSION_TOKEN_CATEGORY },
      sessionClaims(),
      ecPair.privateKey,
      'SHA256',
      'ieee-p1363'
    );

    await expect(
      verifyToken(token, {
        jwtKey: primaryRsa.publicKey,
        secretKey: SECRET_KEY
      })
    ).rejects.toBeInstanceOf(TokenVerificationError);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('@clerk/backend 3.36.x: JWT algorithm enforcement (RS256/RS384/RS512 vs ES256)', () => {
  it.each([
    ['RS256', 'RSA-SHA256'],
    ['RS384', 'RSA-SHA384'],
    ['RS512', 'RSA-SHA512']
  ] as const)(
    'accepts %s tokens signed with the configured jwtKey',
    async (alg, nodeAlg) => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      const token = signJwt(
        { alg, typ: 'JWT', kid: `kid_${alg}`, cat: SESSION_TOKEN_CATEGORY },
        sessionClaims(),
        primaryRsa.privateKey,
        nodeAlg
      );

      const verified = await verifyToken(token, {
        jwtKey: primaryRsa.publicKey
      });
      expect(verified.sub).toBe('user_123');

      const client = clerkClient({
        secretKey: SECRET_KEY,
        publishableKey: PUBLISHABLE_KEY,
        jwtKey: primaryRsa.publicKey
      });
      const state = await client.authenticateRequest(
        new Request('https://example.com/', {
          headers: { authorization: `Bearer ${token}` }
        })
      );
      expect(state.status).toBe('signed-in');
      expect(fetchSpy).not.toHaveBeenCalled();
    }
  );

  it('rejects ES256 tokens even when verified against their matching EC public key', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const token = signJwt(
      { alg: 'ES256', typ: 'JWT', kid: 'kid_ec', cat: SESSION_TOKEN_CATEGORY },
      sessionClaims(),
      ecPair.privateKey,
      'SHA256',
      'ieee-p1363'
    );

    await expect(
      verifyToken(token, { jwtKey: ecPair.publicKey })
    ).rejects.toBeInstanceOf(TokenVerificationError);

    const client = clerkClient({
      secretKey: SECRET_KEY,
      publishableKey: PUBLISHABLE_KEY,
      jwtKey: ecPair.publicKey
    });
    const state = await client.authenticateRequest(
      new Request('https://example.com/', {
        headers: { authorization: `Bearer ${token}` }
      })
    );
    expect(state.status).toBe('signed-out');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('@clerk/backend 3.36.x: deprecated headerType option pass-through', () => {
  it('types headerType on verifyToken options and forwards it at runtime', async () => {
    expectTypeOf<Parameters<typeof verifyToken>[1]>()
      .toHaveProperty('headerType')
      .toEqualTypeOf<string | string[] | undefined>();

    const token = signJwt(
      { alg: 'RS256', typ: 'JWT', kid: 'kid_hdr', cat: SESSION_TOKEN_CATEGORY },
      sessionClaims(),
      primaryRsa.privateKey,
      'RSA-SHA256'
    );

    const verified = await verifyToken(token, {
      jwtKey: primaryRsa.publicKey,
      headerType: 'JWT'
    });
    expect(verified.sub).toBe('user_123');

    const verifiedArray = await verifyToken(token, {
      jwtKey: primaryRsa.publicKey,
      headerType: ['JWT', 'custom+jwt']
    });
    expect(verifiedArray.sub).toBe('user_123');

    await expect(
      verifyToken(token, {
        jwtKey: primaryRsa.publicKey,
        headerType: 'custom+jwt'
      })
    ).rejects.toBeInstanceOf(TokenVerificationError);
  });
});
