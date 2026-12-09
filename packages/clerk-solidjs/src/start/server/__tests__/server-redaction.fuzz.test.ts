import { afterEach, describe, expect, it, vi } from 'vitest';
import { int, mulberry32, pick, word } from '../../../__tests__/helpers/fuzz';
import { createContentSecurityPolicyHeaders } from '../content-security-policy';
import { createDebugLogger, redactConfig } from '../debug-logger';

describe('fuzzed values into the debug logger', () => {
  afterEach(() => vi.restoreAllMocks());

  it('cuts secrets under any field name, nesting and format (300 seeds)', () => {
    const rng = mulberry32(0x10a);
    const SECRET_FIELDS = [
      'secretKey',
      'machineSecretKey',
      'jwtKey',
      'sessionToken',
      'tokenInHeader',
      'sessionTokenInCookie',
      'refreshTokenInCookie',
      'devBrowserToken',
      'handshakeToken',
      'handshakeNonce'
    ];
    for (let i = 0; i < 300; i++) {
      // The first seven characters of a secret field are kept, by design.
      const marker = `Qm${word(rng, 10, 24)}`;
      const secret = `${word(rng, 7, 7)}${marker}`;
      const field = int(rng, 2)
        ? pick(rng, SECRET_FIELDS)
        : word(rng, 1, 12, 'abcdefghijklmnopqrstuvwxyz');
      const wrap = (value: unknown, depth: number): unknown =>
        depth === 0
          ? value
          : pick(rng, [
              () => ({ [word(rng, 1, 6)]: wrap(value, depth - 1) }),
              () => [wrap(value, depth - 1)],
              () => ({ [field]: wrap(value, depth - 1) })
            ])();
      const value = pick(rng, [
        secret,
        `https://h.example.com/p?${pick(rng, ['token', '__clerk_ticket', 'x'])}=${secret}#${secret}`,
        `/rel?__dev_session=${secret}`,
        new URL(`https://h.example.com/?a=${secret}`),
        new Headers({
          authorization: `Bearer ${secret}`,
          cookie: `__session=${secret}`
        }),
        new Request(`https://h.example.com/?k=${secret}`, {
          headers: { cookie: `a=${secret}` }
        })
      ]);
      const data = { [field]: wrap(value, int(rng, 7)) };
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      const logger = createDebugLogger('fuzz', true);
      logger.debug('data', () => redactConfig(data));
      logger.debug(
        `free text ${pick(rng, ['?', '&', ' ', '"'])}__clerk_${word(rng, 1, 8)}=${secret} eyJ${word(rng, 6, 20)}.${marker}.${word(rng, 0, 10)}`
      );
      logger.commit();
      const output = log.mock.calls.map((call) => call.join(' ')).join('\n');
      log.mockRestore();
      expect(output, JSON.stringify({ field, seed: i })).not.toContain(marker);
    }
  });

  it('logs nothing when disabled, without evaluating lazy entries', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const lazy = vi.fn(() => 'x');
    const logger = createDebugLogger('off', false);
    logger.debug(lazy);
    logger.commit();
    expect(lazy).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
  });
});

describe('fuzzed Content-Security-Policy options', () => {
  const DIRECTIVES = [
    'connect-src',
    'default-src',
    'img-src',
    'script-src',
    'style-src',
    'frame-src',
    'worker-src',
    'base-uri',
    'form-action',
    'trusted-types',
    'require-trusted-types-for',
    'sandbox',
    'upgrade-insecure-requests',
    'report-to',
    'object-src'
  ];
  const VALUES = [
    'self',
    "'self'",
    'SELF',
    'none',
    "'none'",
    'NONE',
    'unsafe-inline',
    'strict-dynamic',
    'script',
    'allow-duplicates',
    'myPolicy',
    'https://cdn.example.com',
    'data:',
    'blob:',
    'https:',
    'allow-scripts',
    'nonce-abc'
  ];
  const parse = (policy: string) =>
    policy.split('; ').map((entry) => {
      const [name, ...values] = entry.split(' ');
      return { name: name!, values };
    });

  it('produces a well-formed policy for any combination (400 seeds)', () => {
    const rng = mulberry32(0xc5b);
    const nonces = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const directives: Record<string, string[]> = {};
      for (let d = int(rng, 5); d > 0; d--) {
        directives[pick(rng, DIRECTIVES)] = Array.from(
          { length: int(rng, 4) },
          () => pick(rng, VALUES)
        );
      }
      const options = {
        strict: rng() < 0.5,
        reportOnly: rng() < 0.3,
        reportTo: rng() < 0.3 ? 'https://report.example.com/csp' : undefined,
        directives
      };
      const hosts = [
        'clerk.example.com',
        ...(rng() < 0.3 ? ['https://proxy.example.com'] : [])
      ];
      const context = JSON.stringify(options);
      const { headers, nonce } = createContentSecurityPolicyHeaders(
        hosts,
        options
      );
      const names = headers.map(([key]) => key.toLowerCase());
      expect(names, context).toContain(
        options.reportOnly
          ? 'content-security-policy-report-only'
          : 'content-security-policy'
      );
      expect(names.includes('reporting-endpoints'), context).toBe(
        !!options.reportTo
      );
      const policy = headers.find(([key]) => /security-policy/i.test(key))![1];
      const entries = parse(policy);
      const directiveNames = entries.map((entry) => entry.name);
      expect(new Set(directiveNames).size, context).toBe(directiveNames.length);
      expect(
        [...directiveNames].sort((a, b) => a.localeCompare(b)),
        context
      ).toEqual(directiveNames);

      for (const { name, values } of entries) {
        if (values.includes("'none'"))
          expect(values, `${name} ${context}`).toEqual(["'none'"]);
        for (const keyword of [
          'self',
          'none',
          'unsafe-inline',
          'strict-dynamic'
        ]) {
          if (/-src$|^base-uri$|^form-action$/.test(name)) {
            expect(values, `${name} ${context}`).not.toContain(keyword);
            expect(values, `${name} ${context}`).not.toContain(
              keyword.toUpperCase()
            );
          }
        }
      }
      const script = entries.find((entry) => entry.name === 'script-src')!;
      const userNoneScript = (directives['script-src'] ?? []).some((v) =>
        /^'?none'?$/i.test(v)
      );
      if (options.strict) {
        expect(nonce, context).toMatch(/^[A-Za-z0-9+/]{22}==$/);
        expect(nonces.has(nonce!)).toBe(false);
        nonces.add(nonce!);
        if (!userNoneScript) {
          expect(script.values, context).toContain(`'nonce-${nonce}'`);
          expect(script.values, context).toContain("'strict-dynamic'");
          if (!(directives['script-src'] ?? []).includes('https:')) {
            expect(script.values, context).not.toContain('https:');
          }
        }
      } else {
        expect(nonce).toBeUndefined();
      }
      if (options.reportTo) {
        expect(
          entries.find((entry) => entry.name === 'report-to')?.values
        ).toEqual(['csp-endpoint']);
      }
      expect(
        entries.find((e) => e.name === 'connect-src')?.values ?? [],
        context
      ).toEqual(
        expect.arrayContaining(
          directives['connect-src']?.some((v) => /^'?none'?$/i.test(v))
            ? ["'none'"]
            : hosts
        )
      );
    }
  });
});
