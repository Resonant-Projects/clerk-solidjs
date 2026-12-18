/**
 * Verifies Clerk webhooks.
 *
 * @example
 * // src/routes/api/webhooks.ts
 * import type { APIHandler } from 'filesystem-routing/api';
 * import { verifyWebhook } from '@resonant-projects/clerk-solidjs/webhooks';
 *
 * export const POST: APIHandler = async ({ request }) => {
 *   try {
 *     const event = await verifyWebhook(request);
 *     // event.type, event.data
 *     return new Response(null, { status: 204 });
 *   } catch {
 *     return new Response('Invalid webhook signature', { status: 400 });
 *   }
 * };
 */
export * from '@clerk/backend/webhooks';
