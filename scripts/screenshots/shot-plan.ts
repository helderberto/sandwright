import { DRAWER_RUN, SHOTS, THEMES, VIEWPORTS } from './constants.ts';

type Shot = (typeof SHOTS)[number];
type Theme = (typeof THEMES)[number];

export interface PlannedShot {
  readonly file: string;
  readonly theme: Theme;
  readonly viewport: (typeof VIEWPORTS)[keyof typeof VIEWPORTS];
  readonly path: string;
  // Crop to this element. Null takes the whole viewport.
  readonly selector: string | null;
}

const SHOT_VIEWS: Readonly<Record<Shot, Omit<PlannedShot, 'file' | 'theme'>>> = {
  desktop: { viewport: VIEWPORTS.desktop, path: '/', selector: null },
  drawer: { viewport: VIEWPORTS.desktop, path: `/?run=${DRAWER_RUN}`, selector: null },
  rail: { viewport: VIEWPORTS.desktop, path: '/', selector: 'nav[aria-label="Projects"]' },
  phone: { viewport: VIEWPORTS.phone, path: '/', selector: null },
};

export const shotPlan = (): readonly PlannedShot[] =>
  SHOTS.flatMap((shot) =>
    THEMES.map((theme) => ({ ...SHOT_VIEWS[shot], file: `dashboard-${shot}-${theme}.png`, theme })),
  );
