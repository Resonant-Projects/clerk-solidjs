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
  return {
    state: scope._$HY.r[key],
    scripts: scripts.map(([tag]) => tag).join('')
  };
};
