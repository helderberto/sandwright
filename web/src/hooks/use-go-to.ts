import { useEffect, useEffectEvent, useRef } from 'react';

import { isTyping } from './use-shortcuts';

export type GoToTarget = 'runs' | 'projects' | 'attention';

const TARGETS: Readonly<Record<string, GoToTarget>> = {
  r: 'runs',
  p: 'projects',
  a: 'attention',
};

const WINDOW_MS = 1000;

// G then R, P or A. Runs before the other shortcuts, so the second key never retries or opens.
export const useGoTo = (onGoTo: (target: GoToTarget) => void): void => {
  const armedAtRef = useRef<number | null>(null);

  const handle = useEffectEvent((event: KeyboardEvent) => {
    if (isTyping(event.target) || event.ctrlKey || event.metaKey || event.altKey) {
      armedAtRef.current = null;
      return;
    }
    const key = event.key.toLowerCase();
    const armed = armedAtRef.current !== null && Date.now() - armedAtRef.current < WINDOW_MS;
    armedAtRef.current = key === 'g' ? Date.now() : null;
    const target = armed && Object.hasOwn(TARGETS, key) ? TARGETS[key] : undefined;
    if (target !== undefined) {
      event.preventDefault();
      onGoTo(target);
    }
  });

  useEffect(() => {
    window.addEventListener('keydown', handle, true);
    return () => {
      window.removeEventListener('keydown', handle, true);
    };
  }, []);
};
