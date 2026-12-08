import { useState, type TouchEvent } from 'react';

import type { Delta } from '@/lib/gesture';

interface Point {
  readonly x: number;
  readonly y: number;
}

const pointOf = (event: TouchEvent): Point | null => {
  const touch = event.changedTouches[0] ?? event.touches[0];
  return touch === undefined ? null : { x: touch.clientX, y: touch.clientY };
};

const deltaOf = (from: Point | null, to: Point | null): Delta =>
  from === null || to === null ? { dx: 0, dy: 0 } : { dx: to.x - from.x, dy: to.y - from.y };

// A finger's drag on an element: how far it is now, and where it ended.
export const useDrag = (onEnd: (delta: Delta) => void) => {
  const [start, setStart] = useState<Point | null>(null);
  const [delta, setDelta] = useState<Delta>({ dx: 0, dy: 0 });
  return {
    delta,
    handlers: {
      onTouchStart: (event: TouchEvent) => {
        setStart(pointOf(event));
        setDelta({ dx: 0, dy: 0 });
      },
      onTouchMove: (event: TouchEvent) => {
        setDelta(deltaOf(start, pointOf(event)));
      },
      onTouchEnd: (event: TouchEvent) => {
        const end = deltaOf(start, pointOf(event));
        setStart(null);
        setDelta({ dx: 0, dy: 0 });
        onEnd(end);
      },
    },
  };
};
