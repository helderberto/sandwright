import { render as baseRender } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ReactElement } from 'react';

export { act, fireEvent, screen, waitFor, within } from '@testing-library/react';

export const render = (ui: ReactElement) => {
  const user = userEvent.setup();
  return { ...baseRender(ui), user };
};
