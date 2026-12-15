import {
  ClerkFailed,
  ClerkLoading,
  Show,
  SignInButton,
  SignOutButton,
  UserButton,
} from "@resonant-projects/clerk-solidjs";

export default function Home() {
  return (
    <main>
      <h1>clerk-solidjs</h1>
      <ClerkLoading>
        <p>Loading...</p>
      </ClerkLoading>
      <ClerkFailed>
        <p>Clerk failed to load.</p>
      </ClerkFailed>
      <Show when="signed-out">
        <div data-testid="signed-out-state">
          <SignInButton>
            <button>Sign in</button>
          </SignInButton>
          <a href="/sign-up">Sign up</a>
        </div>
      </Show>
      <Show when="signed-in">
        <div data-testid="signed-in-state">
          <UserButton />
          <SignOutButton />
        </div>
      </Show>
      <nav>
        <a href="/protected">Protected Page</a> <a href="/me">Me</a>{" "}
        <a href="/pricing">Pricing</a>
      </nav>
    </main>
  );
}
