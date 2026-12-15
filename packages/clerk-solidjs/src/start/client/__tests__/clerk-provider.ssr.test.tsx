import { createRouter, memoryHistory } from '@solidjs/router';
import { HydrationScript, renderToString } from '@solidjs/web';
import { provideRequestEvent } from '@solidjs/web/storage';
import { describe, expect, it, vi } from 'vitest';
import { ClerkProvider } from '..';
import { TEST_PUBLISHABLE_KEY } from '../../../__tests__/helpers/fake-clerk-js';
import { Show } from '../../../components';
import { signedInInitState } from './fixtures';
import { readHydratedClerkState } from './ssr-fixture';

const Router = createRouter({ history: memoryHistory(), routes: [] });

const renderPage = (
  locals: Record<string, unknown>,
  nonce?: string,
  count = 1
) =>
  provideRequestEvent(
    {
      request: new Request('http://localhost:3000/'),
      response: { headers: new Headers() },
      locals,
      nonce
    } as any,
    () =>
      renderToString(
        () => (
          <html>
            <head>
              <HydrationScript />
            </head>
            <body>
              {Array.from({ length: count }, () => (
                <Router>
                  {() => (
                    <ClerkProvider>
                      <Show when="signed-in">
                        <p>signed-in</p>
                      </Show>
                      <Show when="signed-out">
                        <p>signed-out</p>
                      </Show>
                    </ClerkProvider>
                  )}
                </Router>
              ))}
            </body>
          </html>
        ),
        { nonce: nonce }
      )
  );

describe('SolidStart ClerkProvider on the server', () => {
  it('renders from the request state and hands it to the browser through the hydration registry', () => {
    const html = renderPage(
      { clerkInitialState: signedInInitState() },
      'nonce-123'
    );

    expect(html).toContain('signed-in');
    expect(html).not.toContain('signed-out');

    const { state, scripts } = readHydratedClerkState(html);
    expect(scripts).toContain('<script nonce="nonce-123">');
    expect(state.__internal_clerk_state.__clerk_ssr_state.userId).toBe(
      'user_1'
    );
  });

  it('serializes a separate snapshot for each sibling provider', () => {
    const html = renderPage(
      { clerkInitialState: signedInInitState() },
      undefined,
      2
    );
    const userIds = readHydratedClerkState(html).states.map(
      (state) => state.__internal_clerk_state.__clerk_ssr_state.userId
    );
    expect(userIds).toEqual(['user_1', 'user_1']);
  });

  it('escapes the state so a value cannot close the script element', () => {
    const html = renderPage({
      clerkInitialState: signedInInitState({
        __signInUrl: '/sign-in</script><script>alert(1)</script>'
      })
    });

    expect(html).not.toContain('</script><script>alert(1)');
    expect(
      readHydratedClerkState(html).state.__internal_clerk_state.__signInUrl
    ).toBe('/sign-in</script><script>alert(1)</script>');
  });

  it('renders no state script when the middleware did not run', () => {
    // Without the middleware's state, the key comes from the env.
    vi.stubEnv('VITE_CLERK_PUBLISHABLE_KEY', TEST_PUBLISHABLE_KEY);
    const html = renderPage({});
    vi.unstubAllEnvs();

    expect(html).not.toContain(
      '@resonant-projects/clerk-solidjs:initial-state'
    );
  });
});
