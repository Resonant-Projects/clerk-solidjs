import { runInNewContext } from 'node:vm';
import type { ClerkState } from '../types';

export const readHydratedClerkState = (html: string) => {
  const key = '@resonant-projects/clerk-solidjs:initial-state';
  const scope = {
    _$HY: { r: {} as Record<string, ClerkState> }
  };
  const scripts = [...html.matchAll(/<script\b[^>]*>(.*?)<\/script>/gs)].filter(
    (script) => script[1].includes(key)
  );
  for (const script of scripts)
    runInNewContext(script[1], Object.assign(scope, { self: scope }));
  const states = Object.entries(scope._$HY.r)
    .filter(([entry]) => entry.startsWith(`${key}:`))
    .map(([, state]) => state);
  return {
    state: states[0],
    states,
    scripts: scripts.map(([tag]) => tag).join('')
  };
};
