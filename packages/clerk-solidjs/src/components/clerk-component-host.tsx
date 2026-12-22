import {
  Accessor,
  Component,
  createEffect,
  createMemo,
  createSignal,
  JSX,
  on,
  onCleanup,
  onMount,
  Show,
  untrack
} from 'solid-js';
import { usePortalRoot } from '../contexts/portal';
import type { MountProps, OpenProps } from '../types';

/**
 * What an `__experimental_asProvider` component hands its Outlet: how to
 * mount it, and its props, kept current.
 */
export type OutletContextValue = Pick<
  MountProps,
  'mount' | 'unmount' | 'updateProps'
> & {
  props: Accessor<Record<string, unknown>>;
  /** The provider's `fallback`, shown where the Outlet is until Clerk renders. */
  fallback: () => JSX.Element;
  /**
   * Whether the component is a provider. It provides this context either
   * way, as its children resolve beneath it, so an Outlet checks.
   */
  asProvider: () => boolean;
};

export type FallbackProp = {
  /** Rendered until the Clerk component has rendered, including on the server. */
  fallback?: JSX.Element;
};

const isMountProps = (props: any): props is MountProps => {
  return 'mount' in props;
};

const isOpenProps = (props: any): props is OpenProps => {
  return 'open' in props;
};

/**
 * Calls `onReady` once Clerk has rendered into `node`: once it has children,
 * or an element matching `selector`.
 */
const watchRendered = (
  node: HTMLDivElement,
  selector: string | undefined,
  onReady: () => void
) => {
  // clerk-js sets the ready marker on the node itself, as @clerk/react's
  // `[data-clerk-component=…][data-component-status="ready"]` expects.
  const isReady = () =>
    node.childElementCount > 0 && (!selector || node.matches(selector));
  if (isReady()) {
    onReady();
    return;
  }
  const observer = new MutationObserver(() => {
    if (!isReady()) return;
    observer.disconnect();
    onReady();
  });
  observer.observe(node, {
    childList: true,
    subtree: true,
    attributes: !!selector
  });
  onCleanup(() => observer.disconnect());
};

type HostProps = (MountProps | OpenProps) & {
  /** Set as `data-clerk-component` on the host element. */
  component: string;
  fallback?: JSX.Element;
  /** A selector the host matches once Clerk has rendered into it. */
  readySelector?: string;
};

/**
 * The element a Clerk component mounts into. It renders on the server and
 * before clerk-js loads; IsomorphicClerk queues the mount until clerk-js is
 * ready. `fallback` shows until Clerk has rendered.
 */
export const ClerkComponentHost: Component<HostProps> = (props) => {
  let node: HTMLDivElement | undefined;
  let mounted = false;
  const [rendered, setRendered] = createSignal(false);

  // An UNSAFE_PortalProvider's container, unless the props name their own.
  const getContainer = usePortalRoot();
  // Spreading reads every key, so this re-runs when any prop changes, whether
  // the caller passes a splitProps proxy or an object literal. Clerk keeps the
  // object it is given, so it gets a plain copy rather than a live Solid proxy.
  const snapshot = createMemo(() => ({
    ...(getContainer && { getContainer }),
    ...props.props
  }));

  onMount(() => {
    if (!node) return;
    if (isMountProps(props)) {
      props.mount(node, untrack(snapshot));
      watchRendered(
        node,
        untrack(() => props.readySelector),
        () => setRendered(true)
      );
    } else if (isOpenProps(props)) {
      props.open(untrack(snapshot));
    }
    mounted = true;
  });

  createEffect(
    on(
      snapshot,
      (current) => {
        if (mounted && node && isMountProps(props)) {
          void props.updateProps({ node, props: current });
        }
      },
      { defer: true }
    )
  );

  onCleanup(() => {
    if (!mounted || !node) return;
    if (isMountProps(props)) {
      props.unmount(node);
    } else if (isOpenProps(props)) {
      props.close();
    }
  });

  return (
    <>
      <Show when={!rendered()}>{props.fallback}</Show>
      <div
        ref={(el) => {
          node = el;
        }}
        data-clerk-component={props.component}
      />
    </>
  );
};
