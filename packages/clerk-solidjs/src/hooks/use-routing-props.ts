import type { RoutingOptions } from '@clerk/shared/types';
import { merge, omit, untrack } from 'solid-js';
import { errorThrower } from '../errors/error-thrower';
import {
  incompatibleRoutingWithPathProvidedError,
  noPathProvidedError
} from '../errors/messages';

/**
 * A component's props with Clerk's routing defaults, as
 * `@clerk/react/internal`'s `useRoutingProps`: path routing unless the props
 * or `routingOptions` say otherwise, which needs a `path`, and no `path`
 * with any other routing. The props stay reactive; the checks run once.
 *
 * @internal
 */
export function useRoutingProps<T extends RoutingOptions>(
  componentName: string,
  props: T,
  routingOptions?: RoutingOptions
): T {
  const routing = () =>
    props.routing || routingOptions?.routing || ('path' as const);

  untrack(() => {
    if (routing() === 'path') {
      if (!(props.path || routingOptions?.path)) {
        errorThrower.throw(noPathProvidedError(componentName));
      }
    } else if (props.path) {
      errorThrower.throw(
        incompatibleRoutingWithPathProvidedError(componentName)
      );
    }
  });

  // `path` and `routing` come only from the getters below: merge reads
  // an undefined value as absent and falls back to an earlier source, so a
  // path left in one would survive non-path routing.
  const others = omit(props, 'path', 'routing');
  const options = omit(routingOptions ?? {}, 'path', 'routing');
  return merge(options, others, {
    get routing() {
      return routing();
    },
    get path() {
      return routing() === 'path'
        ? props.path || routingOptions?.path
        : undefined;
    }
  }) as unknown as T;
}
