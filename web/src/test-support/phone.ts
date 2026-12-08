import { fireEvent } from './testing-library';

import { setUpTriage } from './triage';

// A phone: narrow, so the layout for one thumb shows. Other media queries don't match.
export const setUpPhone = () => {
  setUpTriage();
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query.includes('max-width: 639px'),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
  window.history.replaceState(null, '', '/');
};

const touch = (x: number, y: number) => [{ clientX: x, clientY: y }];

// A finger dragged across an element, from one point to another.
export const drag = ({
  element,
  from,
  to,
}: {
  readonly element: Element;
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
}) => {
  fireEvent.touchStart(element, { touches: touch(...from), changedTouches: touch(...from) });
  fireEvent.touchMove(element, { touches: touch(...to), changedTouches: touch(...to) });
  fireEvent.touchEnd(element, { touches: [], changedTouches: touch(...to) });
};
