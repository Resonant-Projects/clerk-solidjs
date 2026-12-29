import { RedirectToSignIn, Show, useUser } from "@resonant-projects/clerk-solidjs";

// The browser guards this page: a signed-out visitor is sent to sign-in and
// comes back here afterwards. See me.tsx for a check on the server.
export default function Protected() {
  const { user } = useUser();
  return (
    <main>
      <Show when="signed-in" fallback={<RedirectToSignIn />}>
        <p>Welcome, {user()?.fullName || user()?.username || user()?.id}</p>
      </Show>
      <a href="/">Back</a>
    </main>
  );
}
