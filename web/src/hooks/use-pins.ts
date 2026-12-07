import { useState } from 'react';

import { readPins, togglePin, writePins } from '@/lib/pins';

const storage = () => window.localStorage;

// The projects pinned to the top of the rail, kept in the browser.
export const usePins = (): readonly [readonly string[], (repo: string) => void] => {
  const [pins, setPins] = useState(() => readPins(storage));
  const toggle = (repo: string) => {
    setPins((current) => {
      const next = togglePin(current, repo);
      writePins(storage, next);
      return next;
    });
  };
  return [pins, toggle];
};
