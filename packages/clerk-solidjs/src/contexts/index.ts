export {
  /**
   * The main Clerk context provider. You must wrap your application in a `ClerkProvider` to enable Clerk features.
   *
   * In Vite start mode, import from `@resonant-projects/clerk-solidjs/start` instead.
   *
   * @example
   * ```tsx
   * // App.tsx
   * import { ClerkProvider } from '@resonant-projects/clerk-solidjs';
   * import { createRouter } from '@solidjs/router';
   * import Home from './routes/home';
   *
   * const Router = createRouter({
   *   routes: [{ path: '/', component: Home }]
   * });
   *
   * const App = () => (
   *   <Router>
   *     {(props) => (
   *       <ClerkProvider
   *         publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}
   *       >
   *         {props.children}
   *       </ClerkProvider>
   *     )}
   *   </Router>
   * );
   * ```
   */
  ClerkProvider
} from './clerk';

export { UNSAFE_PortalProvider } from './portal';
