import { ClerkShow, OrganizationSwitcher } from "@resonant-projects/clerk-solidjs";
import { auth } from "@resonant-projects/clerk-solidjs/start/server";
import { createMemo, Loading } from "solid-js";

async function getAuthState() {
  "use server";
  const identity = auth();
  if (!identity.isAuthenticated) throw identity.redirectToSignIn();
  return {
    userId: identity.userId,
    orgId: identity.orgId,
    orgRole: identity.orgRole,
    orgSlug: identity.orgSlug,
  };
}

function Details() {
  const identity = createMemo(() => getAuthState());
  return (
    <>
      <p>Welcome! Your ID is <span data-testid="userId">{identity().userId}</span>!</p>
      <dl>
        <dt>Organization ID</dt>
        <dd data-testid="orgId">{identity().orgId}</dd>
        <dt>Organization role</dt>
        <dd data-testid="orgRole">{identity().orgRole}</dd>
        <dt>Organization slug</dt>
        <dd data-testid="orgSlug">{identity().orgSlug}</dd>
      </dl>
      <OrganizationSwitcher fallback={<span>Loading organizations...</span>} />
    </>
  );
}

export default function Me() {
  return (
    <main>
      <ClerkShow when="signed-in" fallback={<p>You are not signed in.</p>}>
        <Loading fallback={<p>Loading...</p>}><Details /></Loading>
      </ClerkShow>
      <a href="/">Back</a>
    </main>
  );
}
