import { initCopy } from './copy';
import { initMarkers } from './markers';
import { initMermaid } from './mermaid';
import { initMotion } from './motion';
import { initPalette } from './palette';
import { initSheet } from './sheet';
import { initTheme } from './theme';

initTheme();
initPalette();
initSheet();
initCopy();
initMarkers();
initMotion();
void initMermaid();
