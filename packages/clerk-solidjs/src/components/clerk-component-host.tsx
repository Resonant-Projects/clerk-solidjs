import type { JSX } from '@solidjs/web';
import {
  Accessor,
  Component,
  createEffect,
  createSignal,
  onCleanup,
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
  props: Accessor<Record<string, unknown> | undefined>;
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
  return () => observer.disconnect();
};

type HostProps = (MountProps | OpenProps) & {
  /** Set as `data-clerk-component` on the host element. */
  component: string;
  fallback?: JSX.Element;
  ready?: boolean;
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
  let unmount: (() => void) | undefined;
  const [rendered, setRendered] = createSignal(false);
  const getContainer = usePortalRoot();
  const snapshot = () =>
    props.ready === false
      ? undefined
      : {
          ...(getContainer && { getContainer }),
          ...props.props
        };

  createEffect(snapshot, (current) => {
    if (!node || !current) return;
    const target = node;
    if (unmount) {
      if (isMountProps(props)) {
        void untrack(() => props.updateProps)({ node: target, props: current });
      }
      return;
    }
    if (isMountProps(props)) {
      const detach = untrack(() => props.unmount);
      untrack(() => props.mount)(target, current);
      const stopWatching = watchRendered(
        target,
        untrack(() => props.readySelector),
        () => setRendered(true)
      );
      unmount = () => {
        stopWatching?.();
        detach(target);
      };
    } else if (isOpenProps(props)) {
      unmount = untrack(() => props.close);
      untrack(() => props.open)(current);
    }
  });
  onCleanup(() => unmount?.());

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
