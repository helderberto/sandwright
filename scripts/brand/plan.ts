import { LOGO_SIZES, MODES, SMALL_MARK_MAX } from './constants.ts';
import type { Mode } from './constants.ts';
import { adaptiveFaviconSvg, markSvg, tileSvg } from './mark.ts';
import { socialBody } from './social.ts';
import type { Canvas } from './social.ts';

export interface TextJob {
  readonly file: string;
  readonly content: string;
}

export interface RasterJob {
  readonly file: string;
  readonly width: number;
  readonly height: number;
  readonly scale: 1 | 2;
  readonly body: string;
  readonly transparent: boolean;
}

const LOGO_CORNER = 23;
const FAVICON_CORNER = 22;
const FAVICON_SIZES = [16, 32, 48] as const;
const ICON_SIZES = [192, 512] as const;
const APPLE_TOUCH_SIZE = 180;

export const BANNER: Canvas = { width: 2560, height: 800, layout: 'wide' };

export const SOCIAL: readonly (readonly [string, Canvas])[] = [
  ['github-social-preview', { width: 1280, height: 640, layout: 'card' }],
  ['linkedin-banner', { width: 1584, height: 396, layout: 'wide' }],
  ['linkedin-post', { width: 1200, height: 627, layout: 'card' }],
  ['og-image', { width: 1200, height: 630, layout: 'card' }],
  ['square-post', { width: 1080, height: 1080, layout: 'portrait' }],
  ['story', { width: 1080, height: 1920, layout: 'portrait' }],
  ['x-header', { width: 1500, height: 500, layout: 'wide' }],
];

// logo.png, logo-dark-16.png, banner-dark@2x.png: the dark mode and the scale sit in the name.
export const assetName = ({
  stem,
  mode,
  suffix = '',
  scale = 1,
}: {
  stem: string;
  mode: Mode;
  suffix?: string;
  scale?: 1 | 2;
}): string => `${stem}${mode === 'dark' ? '-dark' : ''}${suffix}${scale === 2 ? '@2x' : ''}.png`;

const tileJob = ({
  file,
  size,
  mode,
  corner,
}: {
  file: string;
  size: number;
  mode: Mode;
  corner: number;
}): RasterJob => ({
  file,
  width: size,
  height: size,
  scale: 1,
  body: tileSvg({ mode, size, corner, small: size <= SMALL_MARK_MAX }),
  transparent: corner > 0,
});

const iconJobs = (mode: Mode): readonly RasterJob[] => [
  ...LOGO_SIZES.map((size) =>
    tileJob({
      file: `logo/${assetName({ stem: 'logo', mode, suffix: `-${size}` })}`,
      size,
      mode,
      corner: LOGO_CORNER,
    }),
  ),
  ...FAVICON_SIZES.map((size) =>
    tileJob({
      file: `favicon/${assetName({ stem: 'favicon', mode, suffix: `-${size}` })}`,
      size,
      mode,
      corner: FAVICON_CORNER,
    }),
  ),
  ...ICON_SIZES.map((size) =>
    tileJob({
      file: `favicon/${assetName({ stem: 'icon', mode, suffix: `-${size}` })}`,
      size,
      mode,
      corner: 0,
    }),
  ),
  tileJob({
    file: `favicon/${assetName({ stem: 'apple-touch-icon', mode })}`,
    size: APPLE_TOUCH_SIZE,
    mode,
    corner: 0,
  }),
];

const pictureJobs = ({
  dir,
  stem,
  canvas,
  mode,
}: {
  dir: string;
  stem: string;
  canvas: Canvas;
  mode: Mode;
}): readonly RasterJob[] =>
  ([1, 2] as const).map((scale) => ({
    file: `${dir}/${assetName({ stem, mode, scale })}`,
    width: canvas.width,
    height: canvas.height,
    scale,
    body: socialBody({ canvas, mode }),
    transparent: false,
  }));

export const rasterJobs = (): readonly RasterJob[] =>
  MODES.flatMap((mode) => [
    ...iconJobs(mode),
    ...pictureJobs({ dir: 'banner', stem: 'banner', canvas: BANNER, mode }),
    ...SOCIAL.flatMap(([stem, canvas]) => pictureJobs({ dir: 'social', stem, canvas, mode })),
  ]);

export const textJobs = (): readonly TextJob[] => [
  ...MODES.map((mode) => ({
    file: `logo/logo${mode === 'dark' ? '-dark' : ''}.svg`,
    content: tileSvg({ mode, size: 120, corner: LOGO_CORNER }),
  })),
  { file: 'favicon/favicon.svg', content: adaptiveFaviconSvg() },
  ...MODES.map((mode) => ({
    file: `logo/mark${mode === 'dark' ? '-dark' : ''}.svg`,
    content: markSvg({ mode, size: 120 }),
  })),
];

export const icoEntries = (
  mode: Mode,
): { readonly ico: string; readonly images: readonly { size: number; file: string }[] } => ({
  ico: `favicon/favicon${mode === 'dark' ? '-dark' : ''}.ico`,
  images: FAVICON_SIZES.map((size) => ({
    size,
    file: `favicon/${assetName({ stem: 'favicon', mode, suffix: `-${size}` })}`,
  })),
});
