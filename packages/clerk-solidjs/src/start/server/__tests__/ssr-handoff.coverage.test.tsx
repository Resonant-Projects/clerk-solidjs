import { Router } from '@solidjs/router';
import { renderToString } from 'solid-js/web';
import { provideRequestEvent } from 'solid-js/web/storage';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClerkDegraded, ClerkLoading, Show } from '../../../components';
import { ClerkProvider } from '../../client';
import { signedInInitState } from '../../client/__tests__/fixtures';

afterEach(() => {
  vi.unstubAllEnvs();
});

const renderPage = (
  locals: Record<string, unknown>,
  options?: { nonce?: string }
) =>
  provideRequestEvent(
    {
      request: new Request('http://localhost:3000/'),
      response: { headers: new Headers() },
      locals,
      nonce: options?.nonce
    } as any,
    () =>
      renderToString(() => (
        <html>
          <head />
          <body>
            <Router
              url="/"
              root={() => (
                <ClerkProvider>
                  <ClerkLoading>
                    <p>ssr-loading</p>
                  </ClerkLoading>
                  <ClerkDegraded>
                    <p>ssr-degraded</p>
                  </ClerkDegraded>
                  <Show when="signed-in">
                    <p>ssr-signed-in</p>
                  </Show>
                  <Show when="signed-out">
                    <p>ssr-signed-out</p>
                  </Show>
                </ClerkProvider>
              )}
            />
          </body>
        </html>
      ))
  );

describe('SolidStart SSR state handoff edge cases', () => {
  it('renders signed-out state and serializes null user/session into window.__clerk_init_state', () => {
    const signedOut = signedInInitState();
    signedOut.__internal_clerk_state.__clerk_ssr_state = {
      ...signedOut.__internal_clerk_state.__clerk_ssr_state,
      userId: null,
      sessionId: null,
      sessionStatus: null
    } as any;

    const html = renderPage({ clerkInitialState: signedOut });

    expect(html).toContain('ssr-signed-out');
    expect(html).not.toContain('ssr-signed-in');
    expect(html).toContain('ssr-loading');
    expect(html).not.toContain('ssr-degraded');

    const head = html.slice(0, html.indexOf('</head>'));
    expect(head).toContain('window.__clerk_init_state = ');
    expect(head).toContain('"userId":null');
    expect(head).toContain('"sessionId":null');
    expect(head).not.toContain('nonce="undefined"');
  });

  it('serializes redirect and proxy configuration from middleware state into the head script', () => {
    const state = signedInInitState({
      __proxyUrl: 'https://proxy.example.com/__clerk',
      __signInForceRedirectUrl: '/force-in',
      __signUpForceRedirectUrl: '/force-up',
      __signInFallbackRedirectUrl: '/fallback-in',
      __signUpFallbackRedirectUrl: '/fallback-up',
      __newSubscriptionRedirectUrl: '/billing/complete'
    });

    const html = renderPage(
      { clerkInitialState: state },
      { nonce: 'strict-nonce-42' }
    );

    const head = html.slice(0, html.indexOf('</head>'));
    expect(head).toContain('<script nonce="strict-nonce-42">');
    const match = head.match(/window\.__clerk_init_state = (.*);<\/script>/);
    expect(match).not.toBeNull();
    const parsed = JSON.parse(match![1]!);
    expect(parsed.__internal_clerk_state).toMatchObject({
      __proxyUrl: 'https://proxy.example.com/__clerk',
      __signInForceRedirectUrl: '/force-in',
      __signUpForceRedirectUrl: '/force-up',
      __signInFallbackRedirectUrl: '/fallback-in',
      __signUpFallbackRedirectUrl: '/fallback-up',
      __newSubscriptionRedirectUrl: '/billing/complete'
    });
  });

  it('throws missing publishable key error on SSR when neither middleware state nor env provides one', () => {
    expect(() => renderPage({})).toThrow(/Clerk keys are missing/);
  });
});
