import type { APIHandler } from "filesystem-routing/api";
import { verifyWebhook } from "@resonant-projects/clerk-solidjs/webhooks";

// Set CLERK_WEBHOOK_SIGNING_SECRET to the endpoint's signing secret from the Clerk
// Dashboard. Unsigned or forged requests are rejected.
export const POST: APIHandler = async ({ request }) => {
  try {
    const event = await verifyWebhook(request);
    console.log(`Clerk webhook: ${event.type}`);
    return new Response(null, { status: 204 });
  } catch (error) {
    // Logs why, such as a missing signing secret, but not the payload.
    console.error(
      "Clerk webhook verification failed:",
      error instanceof Error ? error.message : error,
    );
    return new Response("Invalid webhook signature", { status: 400 });
  }
};
