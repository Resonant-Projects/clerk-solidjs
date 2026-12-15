import type { JSX } from '@solidjs/web';
import { delegateEvents, isServer } from '@solidjs/web';
import {
  createEffect,
  createMemo,
  children as resolveChildren,
  Show
} from 'solid-js';
import { errorThrower } from '../errors/error-thrower';
import { multipleChildrenInButtonComponent } from '../errors/messages';

export type ButtonComponentName =
  | 'SignInButton'
  | 'SignUpButton'
  | 'SignOutButton'
  | 'SignInWithMetamaskButton'
  | 'InviteMembersButton'
  | 'CheckoutButton'
  | 'PlanDetailsButton'
  | 'SubscriptionDetailsButton';

type ClickHandler =
  JSX.EventHandlerUnion<HTMLButtonElement, MouseEvent> | undefined;

/** Calls a Solid event handler, which can be a function or a bound tuple. */
const callHandler = (handler: ClickHandler, event: MouseEvent) => {
  if (typeof handler === 'function') {
    return (handler as (event: MouseEvent) => unknown)(event);
  }
  if (Array.isArray(handler) && typeof handler[0] === 'function') {
    return (handler[0] as (data: unknown, event: MouseEvent) => unknown)(
      handler[1],
      event
    );
  }
};

const isText = (child: unknown): child is string | number =>
  typeof child === 'string' || typeof child === 'number';

type DelegatedClickTarget = Element & {
  _$$click?: (...args: unknown[]) => unknown;
};

/**
 * Makes `onClick` run after the element's own Solid `onClick`, awaiting it, as
 * @clerk/react does with `child.props.onClick`. A rendered Solid element keeps
 * no props, so this composes in the slot Solid's delegated click dispatch
 * reads (`_$$click`), which also skips disabled elements and stops when a
 * handler calls `stopPropagation`. Returns a function that restores the slot.
 */
const composeClickHandler = (
  element: Element,
  onClick: (event: MouseEvent) => unknown,
  isDisabled: () => boolean
) => {
  const target = element as DelegatedClickTarget;
  let childHandler = target._$$click;
  // Solid calls a bound handler as (data, event), otherwise as (event).
  const composed = function (this: Element, ...args: unknown[]) {
    const event = args[args.length - 1] as MouseEvent;
    // Like a disabled button: no handler runs, and the click does nothing
    // natively either (a submit button child would submit its form).
    if (isDisabled()) {
      event.preventDefault();
      return;
    }
    const result = childHandler?.apply(this, args);
    // Only wait for a handler that returns a promise. Otherwise onClick runs
    // during the dispatch, so its stopPropagation() still stops ancestors.
    if (result && typeof (result as PromiseLike<unknown>).then === 'function') {
      return Promise.resolve(result).then(() => onClick(event));
    }
    return onClick(event);
  };
  Object.defineProperty(target, '_$$click', {
    configurable: true,
    get: () => composed,
    // Solid assigns again when a reactive onClick changes.
    set: (handler) => {
      childHandler = handler;
    }
  });
  return () => {
    delete target._$$click;
    target._$$click = childHandler;
  };
};

/**
 * Renders a Clerk button. Text children, or none, render the default
 * `<button>` with `attributes`. A single element child, such as your own
 * `<button>`, renders as it is and gets the click handler, so buttons never
 * nest: its own `onClick` runs first and is awaited, then the button's
 * `onClick`, then the Clerk call. Server and client choose the same branch,
 * so the markup hydrates.
 */
export const ClerkButton = (props: {
  name: ButtonComponentName;
  defaultText: string;
  attributes: JSX.ButtonHTMLAttributes<HTMLButtonElement>;
  onClick: ClickHandler;
  /** The Clerk call to make after `onClick`. */
  action: () => unknown;
  children?: JSX.Element;
}): JSX.Element => {
  const resolved = resolveChildren(() => props.children);
  const child = createMemo(() => {
    const list = resolved
      .toArray()
      .filter(
        (item) =>
          item !== undefined &&
          item !== null &&
          item !== false &&
          item !== true &&
          item !== ''
      );
    if (list.length > 1) {
      return errorThrower.throw(multipleChildrenInButtonComponent(props.name));
    }
    return list[0];
  });
  const text = createMemo(() => {
    const current = child();
    if (current === undefined) return props.defaultText;
    return isText(current) ? current : undefined;
  });

  const handleClick = async (event: MouseEvent) => {
    // A disabled default button never fires; honour `disabled` for an
    // element child too.
    if (props.attributes.disabled) return;
    await callHandler(props.onClick, event);
    return props.action();
  };

  if (!isServer) {
    delegateEvents(['click']);
    createEffect(
      child,
      (element) => {
        if (!(element instanceof Element)) return;
        if (__DEV__) {
          const ignored = Object.keys(props.attributes).filter(
            (name) => name !== 'disabled'
          );
          if (ignored.length) {
            console.warn(
              `${PACKAGE_NAME}: <${props.name}> sets ${ignored.join(', ')} only on its default button. With your own element as the child, set them on that element.`
            );
          }
        }
        return composeClickHandler(
          element,
          handleClick,
          () => !!props.attributes.disabled
        );
      },
      { transparent: true }
    );
  }

  return (
    <Show
      when={text() === undefined}
      fallback={
        // eslint-disable-next-line @typescript-eslint/no-misused-promises -- composeClickHandler awaits the promise when this button is another button component's child.
        <button {...props.attributes} onClick={handleClick}>
          {text()}
        </button>
      }
    >
      {child()}
    </Show>
  );
};
