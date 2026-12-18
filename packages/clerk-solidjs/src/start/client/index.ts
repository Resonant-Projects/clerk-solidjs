export {
  /**
   * The main Clerk context provider. You must wrap your application in a `ClerkProvider` to enable Clerk features.
   *
   * @example
   * ```tsx
   * // App.tsx
   * import { ClerkProvider } from '@resonant-projects/clerk-solidjs/start';
   * import { createRouter } from '@solidjs/router';
   * import Home from './routes/index';
   *
   * const Router = createRouter({
   *   routes: [{ path: '/', component: Home }]
   * });
   *
   * export default function App() {
   *   return (
   *     <Router>
   *       {(props) => <ClerkProvider>{props.children}</ClerkProvider>}
   *     </Router>
   *   );
   * }
   * ```
   */
  ClerkProvider
} from './clerk-provider';

export type { ClerkState, SolidStartClerkProviderProps } from './types';

export {
  OrganizationList,
  OrganizationProfile,
  SignIn,
  SignUp,
  UserProfile
} from './ui-components';
