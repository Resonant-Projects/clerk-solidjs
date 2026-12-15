import {
  AuthStatus,
  constants,
  createClerkRequest
} from '@clerk/backend/internal';
import { clerkFrontendApiProxy, matchProxyPath } from '@clerk/backend/proxy';
import { parsePublishableKey } from '@clerk/shared/keys';
import { handleNetlifyCacheInDevInstance } from '@clerk/shared/netlifyCacheHandler';
import { patchRequest } from '@clerk/shared/patchRequest';

import { errorThrower } from '../../errors/error-thrower';
import { createAuthenticate } from './auth';
import { clerkClient } from './clerk-client';
import { createContentSecurityPolicyHeaders } from './content-security-policy';
import {
  createDebugLogger,
  redactConfig,
  redactHeaders,
  redactRequest
} from './debug-logger';
import { loadOptions } from './load-options';
import { CLERK_LOCALS, clerkLocals } from './locals';
import { isPoppyDiscoveryPath, poppyDiscoveryResponse } from './poppy';
import type {
  ClerkMiddlewareOptions,
  ClerkMiddlewareOptionsCallback,
  ClerkRequestEvent,
  SessionAuthObjectWithRedirect
} from './types';
import { getResponseClerkState } from './utils';

/** Clerk middleware for the Solid 2 Vite plugin's start mode. */
export type ClerkMiddleware = (
  event: ClerkRequestEvent,
  next: () => Promise<Response>
) => Promise<Response>;

/** Headers that replace the route's own instead of adding a second copy. */
const REPLACED_HEADERS = new Set([
  constants.Headers.ContentSecurityPolicy.toLowerCase(),
  constants.Headers.ContentSecurityPolicyReportOnly.toLowerCase(),
  constants.Headers.ReportingEndpoints.toLowerCase()
]);

const REPORTING_ENDPOINTS = constants.Headers.ReportingEndpoints.toLowerCase();

/** The `name="url"` members of a Reporting-Endpoints dictionary. */
const reportingEndpoints = (value: string) =>
  (value.match(/(?:[^,"]|"(?:\\.|[^"\\])*")+/g) ?? [])
    .map((member) => member.trim())
    .filter(Boolean);

const endpointName = (member: string) =>
  member.split('=')[0].trim().toLowerCase();

/**
 * Sets a replaced header. Reporting-Endpoints names several groups, so the
 * route's other groups stay and only Clerk's own are replaced.
 */
const setReplacedHeader = (target: Headers, key: string, value: string) => {
  const existing = target.get(key);
  if (key !== REPORTING_ENDPOINTS || existing === null) {
    target.set(key, value);
    return;
  }
  const ours = reportingEndpoints(value);
  const names = new Set(ours.map(endpointName));
  target.set(
    key,
    [
      ...reportingEndpoints(existing).filter(
        (member) => !names.has(endpointName(member))
      ),
      ...ours
    ].join(', ')
  );
};

const appendHeaders = (target: Headers, headers: Headers) => {
  // Append, so several Set-Cookie headers survive. A second CSP would be
  // enforced as well as the first, so Clerk's replaces the route's.
  headers.forEach((value, key) =>
    REPLACED_HEADERS.has(key)
      ? setReplacedHeader(target, key, value)
      : target.append(key, value)
  );
};

/**
 * A copy of the Response with the headers added. Never the route's own
 * object: a Response a route reuses across requests must not keep one
 * visitor's session cookies, and some Responses have immutable headers.
 * Properties set on the Response itself carry over. Only string keys: Node 22's
 * Response keeps its state and headers under enumerable symbol keys.
 */
const withHeaders = (
  response: Response,
  headers: Headers,
  staged: Headers
): Response => {
  const merged = new Headers(response.headers);
  const stagedEndpoints = staged.get(REPORTING_ENDPOINTS);
  if (stagedEndpoints && !merged.has(REPORTING_ENDPOINTS)) {
    merged.set(REPORTING_ENDPOINTS, stagedEndpoints);
  }
  appendHeaders(merged, headers);
  const copy = new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: merged
  });
  for (const key of Object.keys(response)) {
    (copy as unknown as Record<string, unknown>)[key] = (
      response as unknown as Record<string, unknown>
    )[key];
  }
  return copy;
};

/**
 * Authenticates each request with Clerk. It stores the session auth object
 * in `event.locals.auth`, makes `auth()` work for the rest of the request,
 * hands the auth state to the browser, and adds Clerk's response headers
 * (session-refresh cookies and `x-clerk-auth-*` diagnostics). Requests with
 * an API key, M2M or OAuth token are authenticated too; read them with
 * `auth({ acceptsToken })`.
 *
 * Options not passed come from the `CLERK_*` env, read per request. Pass a
 * function to compute them per request, for example from runtime bindings.
 * `frontendApiProxy` serves Clerk's Frontend API from this app,
 * `contentSecurityPolicy` sets a CSP that allows Clerk, `poppy` (a Clerk
 * preview) serves Poppy discovery at `/.well-known/poppy.json` and
 * `/.well-known/oauth-protected-resource`, and `debug` logs each request's
 * auth.
 *
 * @example
 * // src/middleware.ts
 * import { clerkMiddleware } from '@resonant-projects/clerk-solidjs/start/server';
 *
 * export default clerkMiddleware();
 */
export const clerkMiddleware = (
  options?: ClerkMiddlewareOptions | ClerkMiddlewareOptionsCallback
): ClerkMiddleware => {
  /**
   * Authenticates and fills `locals`. Returns the Response to send instead of
   * running the route (a handshake redirect, or a proxied Frontend API
   * request), or the headers to add to the route's.
   */
  const authenticate = async (
    event: ClerkRequestEvent
  ): Promise<{ response: Response } | { headers: Headers }> => {
    const clerkRequest = createClerkRequest(patchRequest(event.request));
    const resolvedOptions =
      typeof options === 'function'
        ? await options({ url: clerkRequest.clerkUrl, event })
        : options;
    const logger = createDebugLogger(
      'clerkMiddleware',
      !!resolvedOptions?.debug
    );
    try {
      const { middlewareOptions, ...loadedOptions } = loadOptions(
        clerkRequest,
        resolvedOptions
      );
      const { contentSecurityPolicy, frontendApiProxyPath } = middlewareOptions;
      logger.debug('options', () =>
        redactConfig({ ...loadedOptions, ...middlewareOptions })
      );
      logger.debug('url', () => redactRequest(clerkRequest));

      // A Frontend API request goes to Clerk as it is, before authenticating:
      // it carries the browser's own credentials for Clerk.
      if (
        frontendApiProxyPath &&
        matchProxyPath(event.request, { proxyPath: frontendApiProxyPath })
      ) {
        logger.debug('frontendApiProxy', `proxied to ${frontendApiProxyPath}`);
        return {
          response: await clerkFrontendApiProxy(event.request, {
            proxyPath: frontendApiProxyPath,
            publishableKey: loadedOptions.publishableKey,
            secretKey: loadedOptions.secretKey
          })
        };
      }

      const client = clerkClient({
        secretKey: loadedOptions.secretKey,
        machineSecretKey: loadedOptions.machineSecretKey,
        publishableKey: loadedOptions.publishableKey,
        jwtKey: loadedOptions.jwtKey,
        // Fixed when the client is built: authenticateRequest() ignores both.
        apiUrl: loadedOptions.apiUrl,
        apiVersion: loadedOptions.apiVersion,
        domain: loadedOptions.domain,
        proxyUrl: loadedOptions.proxyUrl,
        isSatellite: loadedOptions.isSatellite
      });

      // Poppy discovery is public, so it is served before authenticating,
      // as @clerk/nextjs does. With `poppy` off the app keeps these paths.
      if (loadedOptions.poppy && isPoppyDiscoveryPath(clerkRequest.clerkUrl)) {
        // authenticateRequest() would reject a missing or malformed
        // publishable key. Reject it here too, so a broken config fails
        // loudly instead of serving discovery.
        parsePublishableKey(loadedOptions.publishableKey, { fatal: true });
        logger.debug('poppy', `served ${clerkRequest.clerkUrl.pathname}`);
        return {
          response: await poppyDiscoveryResponse(
            event.request,
            clerkRequest.clerkUrl,
            client,
            loadedOptions.poppy
          )
        };
      }

      if (loadedOptions.poppy && typeof loadedOptions.poppy === 'object') {
        loadedOptions.poppy = true;
      }
      const requestState = await client.authenticateRequest(clerkRequest, {
        ...loadedOptions,
        acceptsToken: 'any'
      });
      logger.debug('requestState', () => ({
        status: requestState.status,
        reason: requestState.reason,
        headers: redactHeaders(requestState.headers)
      }));

      const locationHeader = requestState.headers.get(
        constants.Headers.Location
      );
      if (locationHeader) {
        // Netlify would otherwise serve the cached redirect again, in a loop.
        handleNetlifyCacheInDevInstance({
          locationHeader,
          requestStateHeaders: requestState.headers,
          publishableKey: requestState.publishableKey
        });
        return {
          response: new Response(null, {
            status: 307,
            headers: requestState.headers
          })
        };
      }
      if (requestState.status === AuthStatus.Handshake) {
        return errorThrower.throw('Clerk: handshake status without redirect');
      }

      const authenticateFn = createAuthenticate(clerkRequest, requestState);
      const locals = clerkLocals(event.locals);
      locals[CLERK_LOCALS] = { requestState, authenticate: authenticateFn };
      // The session object, as before, even when a machine token authenticated
      // the request: those are only returned by auth({ acceptsToken }).
      const sessionAuth = authenticateFn() as SessionAuthObjectWithRedirect;
      locals.auth = sessionAuth;
      locals.clerkInitialState = getResponseClerkState(
        requestState,
        loadedOptions
      ).clerkInitialState;
      logger.debug('auth', () => ({
        userId: sessionAuth.userId,
        sessionId: sessionAuth.sessionId,
        orgId: sessionAuth.orgId ?? null,
        tokenType: sessionAuth.tokenType,
        debug: redactConfig(sessionAuth.debug())
      }));

      const headers = new Headers(requestState.headers);
      if (contentSecurityPolicy) {
        const host = (
          parsePublishableKey(loadedOptions.publishableKey)?.frontendApi ?? ''
        ).replace('$', '');
        // A proxy on another origin is where the browser calls instead.
        let proxyOrigin: string | undefined;
        try {
          if (loadedOptions.proxyUrl) {
            proxyOrigin = new URL(loadedOptions.proxyUrl).origin;
          }
        } catch {
          // Not an absolute URL: nothing to add.
        }
        const csp = createContentSecurityPolicyHeaders(
          [host, proxyOrigin].filter((value): value is string => !!value),
          contentSecurityPolicy
        );
        csp.headers.forEach(([key, value]) => headers.set(key, value));
        if (csp.nonce) {
          locals.clerkNonce = csp.nonce;
          event.nonce = csp.nonce;
        }
        logger.debug('Clerk generated CSP', () => ({ headers: csp.headers }));
      }
      return { headers };
    } finally {
      logger.commit();
    }
  };

  return async (event, next) => {
    const result = await authenticate(event);
    if ('response' in result) return result.response;

    try {
      return withHeaders(await next(), result.headers, event.response.headers);
    } catch (error) {
      if (error instanceof Response) {
        return withHeaders(error, result.headers, event.response.headers);
      }
      // Start mode turns an application failure into a response outside
      // the middleware chain.
      if (!event.response.committed) {
        appendHeaders(event.response.headers, result.headers);
      }
      throw error;
    }
  };
};
