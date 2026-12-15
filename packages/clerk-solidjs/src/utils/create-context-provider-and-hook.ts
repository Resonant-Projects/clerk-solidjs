import type { JSX } from '@solidjs/web';
import { createComponent, createContext, useContext } from 'solid-js';

/**
 * A context whose provider computes its value from its props, with a hook
 * that throws outside it. The value is computed once, when the provider
 * renders; pass accessors for values that change.
 */
export function createContextProviderAndHook<T, P extends object>(
  name: string,
  factoryFn: (props: P) => T
) {
  const Context = createContext<T | null>(null);

  const ContextProvider = (
    props: P & { children?: JSX.Element }
  ): JSX.Element =>
    createComponent(Context, {
      value: factoryFn(props),
      get children() {
        return props.children;
      }
    });

  const useContextOrThrow = () => {
    const ctx = useContext(Context);
    if (ctx === null) {
      throw new Error(`${name} not found`);
    }
    return ctx;
  };

  return [ContextProvider, useContextOrThrow] as const;
}
