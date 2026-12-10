import { mix, nudge } from './color.ts';
import { contrastRatio } from './contrast.ts';
import { pickStatuses } from './status.ts';
import type { Adjustment, Converted, GroveTheme } from './types.ts';

interface Fitted {
  readonly token: string;
  readonly value: string;
  readonly adjustment: Adjustment | null;
}

const fit = ({
  token,
  colour,
  against,
  min,
  why,
}: {
  readonly token: string;
  readonly colour: string;
  readonly against: readonly string[];
  readonly min: number;
  readonly why: string;
}): Fitted => {
  const value = nudge({ colour, against, min });
  return {
    token,
    value,
    adjustment: value === colour ? null : { token, from: colour, to: value, why },
  };
};

const plain = (token: string, value: string): Fitted => ({ token, value, adjustment: null });

const bestOn = ({
  ground,
  options,
}: {
  readonly ground: string;
  readonly options: readonly string[];
}): string =>
  options.toSorted((a, b) => contrastRatio(b, ground) - contrastRatio(a, ground))[0] ?? '#000000';

const STATUS_TOKEN = {
  failed: 'status-failed',
  done: 'status-done',
  incomplete: 'status-incomplete',
  running: 'status-running',
  interrupted: 'status-interrupted',
  stopped: 'status-stopped',
} as const;

const CANDIDATES = [
  'accent',
  'match',
  'live',
  'stale',
  'agent_claude',
  'agent_codex',
  'agent_copilot',
  'agent_gemini',
  'agent_grok',
];

// Maps one grove theme variant to the dashboard's tokens. Where a pairing
// falls short of the dashboard's contrast checks, the colour moves in
// lightness only, and the move is returned so it can be recorded.
export const convertTheme = (theme: GroveTheme): Converted => {
  const { variant } = theme;
  const c = (key: string): string => theme.colours[key] ?? '#808080';
  const [bg, panel, selection, text, border] = ['bg', 'panel', 'selection', 'text', 'border'].map(
    c,
  );
  const grounds = [bg ?? '', panel ?? '', selection ?? ''];
  const text45 = ({
    token,
    colour,
    why,
  }: {
    readonly token: string;
    readonly colour: string;
    readonly why: string;
  }): Fitted => fit({ token, colour, against: grounds, min: 4.5, why });

  const statuses = pickStatuses(CANDIDATES.flatMap((key) => theme.colours[key] ?? []));
  const statusFits = statuses.flatMap(({ name, colour, synthesized }) => {
    const fitted = fit({
      token: STATUS_TOKEN[name],
      colour,
      against: [bg ?? '', panel ?? ''],
      min: 4.5,
      why: 'status text needs 4.5:1 on the ground and the surface',
    });
    return synthesized
      ? [
          {
            ...fitted,
            adjustment: {
              token: STATUS_TOKEN[name],
              from: 'none',
              to: fitted.value,
              why: 'the theme has no colour near this hue, so one was made',
            },
          },
        ]
      : [fitted];
  });
  const status = (token: string): string =>
    statusFits.find((fitted) => fitted.token === token)?.value ?? '#808080';

  const mutedText = text45({
    token: 'muted-foreground',
    colour: c('muted'),
    why: 'muted text needs 4.5:1 on the ground, surface and selection',
  });
  const queued = { ...mutedText, token: 'status-queued', adjustment: null };
  const primary = fit({
    token: 'primary',
    colour: c('accent'),
    against: [bg ?? '', panel ?? ''],
    min: 4.5,
    why: 'accent text needs 4.5:1 on the ground and the surface',
  });
  const fill = c('accent');
  const readable = (ground: string): string =>
    bestOn({ ground, options: [bg ?? '', text ?? '', '#000000', '#ffffff'] });
  const shell =
    variant === 'dark' ? mix({ from: panel ?? '', to: '#000000', share: 0.3 }) : (text ?? '');
  const shellText = fit({
    token: 'shell-foreground',
    colour: readable(shell),
    against: [shell],
    min: 4.5,
    why: 'header text needs 4.5:1 on the header',
  });
  const foreground = text45({
    token: 'foreground',
    colour: text ?? '',
    why: 'body text needs 4.5:1 on the ground, surface and selection',
  });
  const failed = status('status-failed');

  const fits: readonly Fitted[] = [
    plain('background', bg ?? ''),
    foreground,
    plain('surface', panel ?? ''),
    { ...foreground, token: 'surface-foreground', adjustment: null },
    plain('muted', selection ?? ''),
    mutedText,
    plain('border', border ?? ''),
    fit({
      token: 'input',
      colour: border ?? '',
      against: [bg ?? ''],
      min: 3,
      why: 'a control border needs 3:1 on the ground',
    }),
    fit({
      token: 'ring',
      colour: c('accent'),
      against: [bg ?? ''],
      min: 3,
      why: 'the focus ring needs 3:1 on the ground',
    }),
    plain('accent', selection ?? ''),
    { ...foreground, token: 'accent-foreground', adjustment: null },
    primary,
    plain('primary-foreground', readable(primary.value)),
    plain('primary-fill', fill),
    plain('primary-fill-foreground', readable(fill)),
    plain('popover', panel ?? ''),
    { ...foreground, token: 'popover-foreground', adjustment: null },
    plain('destructive', failed),
    plain('graph', border ?? ''),
    plain('shell', shell),
    shellText,
    fit({
      token: 'shell-muted',
      colour: c('muted'),
      against: [shell],
      min: 4.5,
      why: 'muted header text needs 4.5:1 on the header',
    }),
    plain('shell-border', mix({ from: shell, to: shellText.value, share: 0.2 })),
    plain('status-running-dot', status('status-running')),
    queued,
    ...statusFits,
  ];
  return {
    tokens: Object.fromEntries(fits.map((fitted) => [fitted.token, fitted.value])),
    adjustments: fits.flatMap((fitted) => (fitted.adjustment === null ? [] : [fitted.adjustment])),
  };
};
