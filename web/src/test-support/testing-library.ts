import { render as baseRender } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ReactElement } from 'react';

import { loadLazyScreens } from './lazy-screens';

export { act, fireEvent, screen, waitFor, within } from '@testing-library/react';

// Tests render each screen at once, as an app that has loaded it does.
// lazy-screens.test.tsx covers the loading itself.
await loadLazyScreens();

export const render = (ui: ReactElement) => {
  const user = userEvent.setup();
  return { ...baseRender(ui), user };
};
