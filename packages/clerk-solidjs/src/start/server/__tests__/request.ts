import { commitEventResponse, createRequestEvent } from '@solidjs/web';
import { provideRequestEvent } from '@solidjs/web/storage';
import { clerkMiddleware } from '../middleware';
import type { ClerkRequestEvent } from '../types';

export const requestEvent = (
  url = 'http://localhost:3000/',
  init?: RequestInit
): ClerkRequestEvent => createRequestEvent(new Request(url, init));

export const runStartMiddleware = (
  middleware: ReturnType<typeof clerkMiddleware>,
  event: ClerkRequestEvent,
  next: () => Response | Promise<Response>
) => provideRequestEvent(event, () => middleware(event, async () => next()));

export const startHandler =
  (
    middleware: ReturnType<typeof clerkMiddleware>,
    route: () => Response | Promise<Response>
  ) =>
  async (request: Request) => {
    const event = createRequestEvent(request);
    const response = await runStartMiddleware(middleware, event, route).catch(
      (error: unknown) =>
        error instanceof Response ? error : new Response(null, { status: 500 })
    );
    return commitEventResponse(response, event);
  };
