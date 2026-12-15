import { ClerkProvider } from "@resonant-projects/clerk-solidjs/start";
import { createRouter, intentPreload } from "@solidjs/router";
import Home from "./routes/index";
import Me from "./routes/me";
import Pricing from "./routes/pricing";
import Protected from "./routes/protected";
import SignIn from "./routes/sign-in/[...rest]";
import SignUp from "./routes/sign-up/[...rest]";

const Router = createRouter({
  routes: [
    { path: "/", component: Home },
    { path: "/me", component: Me },
    { path: "/pricing", component: Pricing },
    { path: "/protected", component: Protected },
    { path: "/sign-in/*rest", component: SignIn },
    { path: "/sign-up/*rest", component: SignUp },
  ],
  preloadLinks: intentPreload(),
});

export default function App() {
  return (
    <Router>
      {(props) => <ClerkProvider>{props.children}</ClerkProvider>}
    </Router>
  );
}
