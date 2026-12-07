import { createContext, use } from 'react';

import { DEFAULT_DISPLAY, type DisplaySettings } from '@/lib/display';

export const DisplayContext = createContext<DisplaySettings>(DEFAULT_DISPLAY);

export const useDisplay = (): DisplaySettings => use(DisplayContext);
