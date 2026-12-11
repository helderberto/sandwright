import { useId, useState, type CSSProperties } from 'react';
import { CheckIcon } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { DEFAULT_PALETTE, PALETTES, type Palette, type PaletteToken } from '@/lib/palettes';

const PREVIEW_TOKENS: readonly PaletteToken[] = [
  'background',
  'foreground',
  'surface',
  'border',
  'muted-foreground',
  'primary-fill',
  'primary-fill-foreground',
  'status-running-dot',
  'status-queued',
  'status-done',
  'status-incomplete',
  'status-failed',
];

const STATUS_DOTS = [
  'bg-status-running-dot',
  'bg-status-queued',
  'bg-status-done',
  'bg-status-incomplete',
  'bg-status-failed',
];

const GROUPS = [
  { title: 'Light and dark', has: (palette: Palette) => palette.pinned === undefined },
  { title: 'Dark only', has: (palette: Palette) => palette.pinned === 'dark' },
  { title: 'Light only', has: (palette: Palette) => palette.pinned === 'light' },
];

// Each card sets the tokens on itself, so it previews its palette in the page's own mode.
const previewStyle = (palette: Palette): CSSProperties =>
  Object.fromEntries(
    PREVIEW_TOKENS.map((token) => [
      `--${token}`,
      `light-dark(${palette.light[token]}, ${palette.dark[token]})`,
    ]),
  );

const caption = (palette: Palette): string | null => {
  if (palette.id === DEFAULT_PALETTE) {
    return 'Default';
  }
  if (palette.pinned === undefined) {
    return null;
  }
  return palette.pinned === 'dark' ? 'Dark only' : 'Light only';
};

interface PreviewProps {
  readonly palette: Palette;
}

const Preview = ({ palette }: PreviewProps) => (
  <span
    aria-hidden="true"
    style={previewStyle(palette)}
    className="flex flex-col gap-2 rounded-md border border-border bg-background p-2"
  >
    <span className="flex items-center gap-1.5 rounded-sm border border-border bg-surface px-2 py-1.5">
      {STATUS_DOTS.map((dot) => (
        <span key={dot} className={`size-2 rounded-full ${dot}`} />
      ))}
      <span className="ml-1 h-1 grow rounded-full bg-muted-foreground opacity-60" />
    </span>
    <span className="flex items-center justify-between gap-2">
      <span className="h-1.5 w-8 rounded-full bg-foreground" />
      <span className="h-3 w-8 rounded-sm bg-primary-fill" />
    </span>
  </span>
);

interface CardProps {
  readonly palette: Palette;
  readonly name: string;
  readonly checked: boolean;
  readonly onChange: (id: string) => void;
}

const Card = ({ palette, name, checked, onChange }: CardProps) => {
  const note = caption(palette);
  return (
    <label className="relative flex cursor-pointer flex-col gap-2 rounded-lg border p-2 has-checked:border-foreground has-checked:bg-accent has-focus-visible:ring-3 has-focus-visible:ring-ring/40">
      <input
        type="radio"
        name={name}
        className="sr-only"
        checked={checked}
        onChange={() => {
          onChange(palette.id);
        }}
      />
      <Preview palette={palette} />
      <span className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium">{palette.name}</span>
        {checked ? <CheckIcon aria-hidden="true" className="size-4" /> : null}
      </span>
      {note === null ? null : <span className="text-xs text-muted-foreground">{note}</span>}
    </label>
  );
};

interface ThemeGridProps {
  readonly palette: string;
  readonly onChange: (id: string) => void;
}

export const ThemeGrid = ({ palette, onChange }: ThemeGridProps) => {
  const groupId = useId();
  const [query, setQuery] = useState('');
  const shown = PALETTES.filter((option) =>
    option.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-medium">Palette</legend>
      <Input
        type="search"
        aria-label="Search palettes"
        placeholder="Search palettes"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
        }}
        className="max-w-xs"
      />
      <p role="status" className="text-xs text-muted-foreground">
        {shown.length === 0
          ? 'No palette matches'
          : `${shown.length} ${shown.length === 1 ? 'palette' : 'palettes'}`}
      </p>
      {GROUPS.map(({ title, has }) => {
        const inGroup = shown.filter(has);
        return inGroup.length === 0 ? null : (
          <div key={title} className="flex flex-col gap-2">
            <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(--spacing(36),1fr))] gap-3">
              {inGroup.map((option) => (
                <Card
                  key={option.id}
                  palette={option}
                  name={groupId}
                  checked={option.id === palette}
                  onChange={onChange}
                />
              ))}
            </div>
          </div>
        );
      })}
    </fieldset>
  );
};
