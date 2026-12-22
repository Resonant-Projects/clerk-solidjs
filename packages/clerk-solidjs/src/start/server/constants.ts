import { apiUrlFromPublishableKey } from '@clerk/shared/apiUrlFromPublishableKey';
import { getEnvVariable, getPublicEnvVariables } from '../utils/env';

/**
 * The Clerk environment variables, read when called rather than at import,
 * so runtimes that provide bindings per request (Cloudflare Workers, for
 * example) and env set after startup both work.
 *
 * @internal
 */
export const commonEnvs = () => {
  const publicEnvs = getPublicEnvVariables();

  return {
    PUBLISHABLE_KEY: publicEnvs.publishableKey,
    DOMAIN: publicEnvs.domain,
    PROXY_URL: publicEnvs.proxyUrl,
    IS_SATELLITE: publicEnvs.isSatellite,
    SIGN_IN_URL: publicEnvs.signInUrl,
    SIGN_UP_URL: publicEnvs.signUpUrl,
    TELEMETRY_DISABLED: publicEnvs.telemetryDisabled,
    TELEMETRY_DEBUG: publicEnvs.telemetryDebug,

    // Server-only.
    API_VERSION: getEnvVariable('CLERK_API_VERSION') || 'v1',
    SECRET_KEY: getEnvVariable('CLERK_SECRET_KEY'),
    MACHINE_SECRET_KEY: getEnvVariable('CLERK_MACHINE_SECRET_KEY'),
    CLERK_JWT_KEY: getEnvVariable('CLERK_JWT_KEY'),
    API_URL: getEnvVariable('CLERK_API_URL') || apiUrlFromPublishableKey(publicEnvs.publishableKey),

    // The same name the start-mode ClerkProvider reports in the browser.
    SDK_METADATA: {
      name: `${PACKAGE_NAME}/start`,
      version: PACKAGE_VERSION,
      environment: getEnvVariable('NODE_ENV')
    }
  } as const;
};
