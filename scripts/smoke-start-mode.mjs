import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { createServer } from "node:http";
import { chromium } from "playwright";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
});
process.env.CLERK_PUBLISHABLE_KEY = "pk_test_Y2xlcmsuZXhhbXBsZS5jb20k";
process.env.CLERK_SECRET_KEY = "sk_test_fake";
process.env.CLERK_TELEMETRY_DISABLED = "true";
process.env.CLERK_EXAMPLE_STRICT_CSP = "true";
process.env.CLERK_JWT_KEY = publicKey.export({ type: "spki", format: "pem" });

const toSegment = (value) =>
  Buffer.from(JSON.stringify(value)).toString("base64url");
const authorization = (userId) => {
  const now = Math.floor(Date.now() / 1000);
  const header = toSegment({
    alg: "RS256",
    typ: "JWT",
    cat: "cl_B7d4PD111AAA",
    kid: "smoke",
  });
  const claims = toSegment({
    sub: userId,
    sid: `sess_${userId}`,
    iss: "https://clerk.example.com",
    iat: now - 10,
    nbf: now - 10,
    exp: now + 300,
    v: 2,
  });
  const input = `${header}.${claims}`;
  return `Bearer ${input}.${sign("sha256", Buffer.from(input), privateKey).toString("base64url")}`;
};

function fakeClerk() {
  const user = {
    id: "user_first",
    fullName: "First Listener",
    organizationMemberships: [],
  };
  const client = { sessions: [], signedInSessions: [] };
  const session = {
    id: "sess_user_first",
    status: "active",
    user,
    lastActiveToken: { jwt: { claims: { sid: "sess_user_first" } } },
  };
  const listeners = new Set();
  const clerk = {
    client,
    session,
    user,
    organization: null,
    status: "ready",
    loaded: true,
    on(event, listener, options) {
      if (event === "status" && options?.notify) listener(clerk.status);
    },
    off() {},
    addListener(listener) {
      listeners.add(listener);
      listener(clerk);
      return () => listeners.delete(listener);
    },
    async signOut() {
      clerk.user = null;
      clerk.session = null;
      for (const listener of listeners) listener(clerk);
    },
    mountUserButton() {},
    mountOrganizationSwitcher() {},
    unmountOrganizationSwitcher() {},
    unmountUserButton() {},
    mountPricingTable(node) {
      const list = document.createElement("p");
      list.textContent = "Test price list";
      node.append(list);
      node.setAttribute("data-component-status", "ready");
    },
    unmountPricingTable(node) {
      node.replaceChildren();
    },
    __internal_updateProps() {},
  };
  window.Clerk = clerk;
}

const { listener } =
  await import("../examples/solid-start-mode/dist/server/node.js");
const server = createServer(listener);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = `http://127.0.0.1:${server.address().port}`;
const request = (path, userId) =>
  fetch(new URL(path, base), {
    headers: userId ? { authorization: authorization(userId) } : {},
    redirect: "manual",
  });

try {
  const [first, second, anonymous] = await Promise.all([
    request("/api/me", "user_first"),
    request("/api/me", "user_second"),
    request("/api/me"),
  ]);
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  assert.equal(anonymous.status, 401);
  assert.equal((await first.json()).userId, "user_first");
  assert.equal((await second.json()).userId, "user_second");
  assert.deepEqual(await anonymous.json(), { error: "Unauthorized" });

  const signedOut = await request("/");
  assert.equal(signedOut.headers.get("x-clerk-auth-status"), "signed-out");
  const html = await signedOut.text();
  const nonce = signedOut.headers
    .get("content-security-policy")
    ?.match(/'nonce-([^']+)'/)?.[1];
  assert.ok(nonce);
  assert.match(html, /data-testid="signed-out-state"/);
  assert.ok(html.includes(`<script nonce="${nonce}">`));

  const pages = await Promise.all([
    request("/me", "user_first"),
    request("/me", "user_second"),
  ]);
  const [firstPage, secondPage] = await Promise.all(
    pages.map((page) => page.text()),
  );
  assert.match(firstPage, /user_first/);
  assert.doesNotMatch(firstPage, /user_second|sk_test_fake/);
  assert.match(secondPage, /user_second/);
  assert.doesNotMatch(secondPage, /user_first|sk_test_fake/);

  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      extraHTTPHeaders: { authorization: authorization("user_first") },
    });
    const errors = [];
    page.setDefaultTimeout(8000);
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", (route) =>
      new URL(route.request().url()).origin === base
        ? route.continue()
        : route.fulfill({
            contentType: "text/javascript",
            body: `(${fakeClerk})();`,
          }),
    );
    await page.goto(`${base}/me`);
    const rpc = page.waitForResponse((response) =>
      new URL(response.url()).pathname.startsWith(
        "/_server/data/refreshAuthState",
      ),
    );
    const [authenticatedRpc] = await Promise.all([
      rpc,
      page.getByRole("button", { name: "Refresh auth" }).click(),
    ]);
    assert.equal(authenticatedRpc.status(), 200);

    const browserRequest = authenticatedRpc.request();
    const unauthorizedRpc = await fetch(browserRequest.url(), {
      method: browserRequest.method(),
      headers: {
        "content-type":
          browserRequest.headers()["content-type"] ?? "application/json",
        origin: base,
        referer: `${base}/me`,
      },
      body: browserRequest.postData(),
      redirect: "manual",
    });
    const redirect = unauthorizedRpc.headers.get("x-server-function-redirect");
    assert.match(redirect ?? "", /^307 /);
    const destination = new URL(redirect.slice(4));
    assert.equal(destination.pathname, "/sign-in");
    assert.equal(destination.searchParams.get("redirect_url"), `${base}/me`);
    await page.getByTestId("userId").getByText("user_first").waitFor();
    assert.equal(
      await page.evaluate(() =>
        Object.keys(window._$HY.r).some((key) =>
          key.startsWith("@resonant-projects/clerk-solidjs:initial-state:"),
        ),
      ),
      false,
    );
    await page.goto(`${base}/pricing`);
    await page.getByText("Test price list", { exact: true }).waitFor();
    await page
      .getByText("Loading plans...", { exact: true })
      .waitFor({ state: "detached" });

    await page.goto(base);
    await page
      .getByText("Loading...", { exact: true })
      .waitFor({ state: "detached" });
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.getByTestId("signed-out-state").waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
  console.log(
    "Start mode passed SSR, hydration, server functions, and isolated API requests.",
  );
} finally {
  server.closeAllConnections();
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
}
