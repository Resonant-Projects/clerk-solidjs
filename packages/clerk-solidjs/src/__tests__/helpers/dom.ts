import type { JSX } from '@solidjs/web';
import { render as solidRender } from '@solidjs/web';
import { getQueriesForElement } from '@testing-library/dom';
import { flush } from 'solid-js';
import { afterEach } from 'vitest';

export * from '@testing-library/dom';

const mounted = new Set<() => void>();

export function render(component: () => JSX.Element) {
  const container = document.body.appendChild(document.createElement('div'));
  let dispose: () => void = () => {};
  const unmount = () => {
    if (!mounted.delete(unmount)) return;
    dispose();
    container.remove();
  };
  mounted.add(unmount);
  try {
    dispose = solidRender(component, container);
    flush();
  } catch (error) {
    unmount();
    throw error;
  }
  return { container, unmount, ...getQueriesForElement(container) };
}

export const cleanup = () => {
  for (const unmount of mounted) unmount();
};

afterEach(cleanup);
