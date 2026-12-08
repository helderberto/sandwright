import { render as renderComponent } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ReactElement } from 'react';

import { loadLazyScreens } from './lazy-screens';

export { screen, within } from '@testing-library/react';

// Tests render each screen at once, as an app that has loaded it does.
await loadLazyScreens();

// Renders with a userEvent instance tests drive the component with.
export const render = (ui: ReactElement) => ({
  user: userEvent.setup(),
  ...renderComponent(ui),
});
