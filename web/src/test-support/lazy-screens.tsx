import { act } from '@testing-library/react';
import { createElement, Fragment, Suspense, type ComponentType } from 'react';
import { createRoot } from 'react-dom/client';

import * as screens from '@/components/lazy-screens';
import * as pages from '@/lazy-pages';

const LAZY: readonly (readonly [string, ComponentType<never>])[] = Object.entries({
  ...screens,
  ...pages,
});

const nextTask = async () =>
  new Promise((resolve) => {
    setTimeout(resolve, 0);
  });

// A first render starts each import. The root unmounts before any screen renders without its props.
export const loadLazyScreens = async (): Promise<void> => {
  const root = createRoot(document.createElement('div'));
  act(() => {
    root.render(
      <Suspense>
        {LAZY.map(([name, Screen]) => (
          <Fragment key={name}>{createElement(Screen)}</Fragment>
        ))}
      </Suspense>,
    );
  });
  root.unmount();
  await Promise.all([
    import('@/components/header'),
    import('@/components/pair-device'),
    import('@/components/reviews-panel'),
    import('@/components/run-body'),
    import('@/components/settings-view'),
    import('@/phone-page'),
    import('@/runs-page'),
  ]);
  await nextTask();
};
