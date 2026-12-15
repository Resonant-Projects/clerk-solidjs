import { ClerkLoaded, ClerkShow, OrganizationSwitcher } from "@resonant-projects/clerk-solidjs";
import { auth } from "@resonant-projects/clerk-solidjs/start/server";
import { createMemo, createSignal, Loading } from "solid-js";

function readAuthState() {
  const identity = auth();
  if (!identity.isAuthenticated) throw identity.redirectToSignIn();
  return {
    userId: identity.userId,
    orgId: identity.orgId,
    orgRole: identity.orgRole,
    orgSlug: identity.orgSlug,
  };
}

async function getAuthState() {
  "use server";
  return readAuthState();
}

async function refreshAuthState() {
  "use server";
  return readAuthState();
}

function Details() {
  const snapshot = createMemo(() => getAuthState());
  const [refreshed, setRefreshed] = createSignal<ReturnType<typeof readAuthState>>();
  const identity = () => refreshed() ?? snapshot();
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
      <ClerkLoaded>
        <button onClick={async () => setRefreshed(await refreshAuthState())}>Refresh auth</button>
      </ClerkLoaded>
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
