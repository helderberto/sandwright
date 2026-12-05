import '@/index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/app';
import { resolveTheme } from '@/lib/theme';
import { applyTheme, readStoredPreference, systemPrefersDark } from '@/lib/theme-dom';

// Set the theme class before the first render, so a stored choice never flashes the other theme.
applyTheme(resolveTheme({ preference: readStoredPreference(), systemDark: systemPrefersDark() }));

const root = document.getElementById('root');
if (root === null) {
  throw new Error('The page has no #root element.');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
