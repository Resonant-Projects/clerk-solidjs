export {
  /**
   * The main Clerk context provider. You must wrap your application in a `ClerkProvider` to enable Clerk features.
   *
   * If using SolidStart, import from `@resonant-projects/clerk-solidjs/start` instead.
   *
   * @example
   * ```tsx
   * // App.tsx
   * import { ClerkProvider } from '@resonant-projects/clerk-solidjs';
   *
   * const App = () => (
   *   <Router root={(props) => (
   *     <ClerkProvider publishableKey={import.meta.env.VITE_CLERK_PUBLISHABLE_KEY}>
   *       <Suspense>{props.children}</Suspense>
   *     </ClerkProvider>
   *   )}>
   *     <Route path="/" component={Home} />
   *   </Router>
   * );
   * ```
   */
  ClerkProvider
} from './clerk';

export { UNSAFE_PortalProvider } from './portal';
