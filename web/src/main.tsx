import '@/index.css';

import { LucideProvider } from 'lucide-react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { App } from '@/app';
import { registerShellWorker } from '@/lib/register-shell-worker';
import shellWorkerUrl from '@/sw/shell-worker?worker&url';
import { pinnedMode } from '@/lib/palettes';
import { resolveTheme } from '@/lib/theme';
import {
  applyTheme,
  prepareStoredPalette,
  readStoredPalette,
  readStoredPreference,
  systemPrefersDark,
} from '@/lib/theme-dom';

// Set the theme and palette before the first render, so a stored choice never flashes another.
applyTheme(
  resolveTheme({
    preference: readStoredPreference(),
    systemDark: systemPrefersDark(),
    pinned: pinnedMode(readStoredPalette()),
  }),
);
prepareStoredPalette();

const root = document.getElementById('root');
if (root === null) {
  throw new Error('The page has no #root element.');
}

// Vite's dev server rebuilds on every change, so only a build caches its shell.
if (import.meta.env.PROD) {
  registerShellWorker({ navigator, workerUrl: shellWorkerUrl, build: import.meta.url });
}

createRoot(root).render(
  <StrictMode>
    <LucideProvider strokeWidth={1.5}>
      <App />
    </LucideProvider>
  </StrictMode>,
);
