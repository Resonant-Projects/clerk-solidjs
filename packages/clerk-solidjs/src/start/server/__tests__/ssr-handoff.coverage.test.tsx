import { createRouter } from '@solidjs/router';
import { HydrationScript, renderToString } from '@solidjs/web';
import { provideRequestEvent } from '@solidjs/web/storage';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClerkDegraded, ClerkLoading, Show } from '../../../components';
import { ClerkProvider } from '../../client';
import { signedInInitState } from '../../client/__tests__/fixtures';
import { readHydratedClerkState } from '../../client/__tests__/ssr-fixture';

const Router = createRouter({ routes: [] });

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
      renderToString(
        () => (
          <html>
            <head>
              <HydrationScript />
            </head>
            <body>
              <Router>
                {() => (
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
              </Router>
            </body>
          </html>
        ),
        { nonce: options?.nonce }
      )
  );

describe('SolidStart SSR state handoff edge cases', () => {
  it('renders signed-out state and serializes null user/session into the hydration registry', () => {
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

    const { state, scripts } = readHydratedClerkState(html);
    expect(state.__internal_clerk_state.__clerk_ssr_state).toMatchObject({
      userId: null,
      sessionId: null
    });
    expect(scripts).not.toContain('nonce="undefined"');
  });

  it('serializes redirect and proxy configuration from middleware state into the hydration script', () => {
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

    const { state: parsed, scripts } = readHydratedClerkState(html);
    expect(scripts).toContain('<script nonce="strict-nonce-42">');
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
