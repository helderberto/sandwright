import '@/index.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/app';
import { resolveTheme } from '@/lib/theme';
import {
  applyTheme,
  prepareStoredPalette,
  readStoredPreference,
  systemPrefersDark,
} from '@/lib/theme-dom';

// Set the theme and palette before the first render, so a stored choice never flashes another.
applyTheme(resolveTheme({ preference: readStoredPreference(), systemDark: systemPrefersDark() }));
prepareStoredPalette();

const root = document.getElementById('root');
if (root === null) {
  throw new Error('The page has no #root element.');
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
