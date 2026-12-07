import { render as renderComponent } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ReactElement } from 'react';

export { screen, within } from '@testing-library/react';

// Renders with a userEvent instance tests drive the component with.
export const render = (ui: ReactElement) => ({
  user: userEvent.setup(),
  ...renderComponent(ui),
});
