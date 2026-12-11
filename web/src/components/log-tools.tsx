import { ArrowDownToLineIcon, DownloadIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { isLevelFilter, LEVEL_FILTERS, type LevelFilter } from '@/lib/log-level';

import { CopyButton } from './copy-button';

const TOOL = 'h-6 px-2 text-xs aria-pressed:bg-accent';

const download = (text: string): void => {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'run.log';
  link.click();
  URL.revokeObjectURL(url);
};

interface LogToolsProps {
  readonly level: LevelFilter;
  readonly onLevelChange: (level: LevelFilter) => void;
  readonly wrap: boolean;
  readonly onWrapChange: (wrap: boolean) => void;
  readonly text: string;
  readonly onLatest: () => void;
}

// Filter, copy, download, wrap and jump to the end of a run's log. Copy and Download take the visible text.
export const LogTools = ({
  level,
  onLevelChange,
  wrap,
  onWrapChange,
  text,
  onLatest,
}: LogToolsProps) => (
  <div className="flex flex-wrap items-center gap-2">
    <select
      aria-label="Level"
      value={level}
      className="h-6 rounded-md border bg-transparent px-1.5 text-xs"
      onChange={(event) => {
        if (isLevelFilter(event.target.value)) {
          onLevelChange(event.target.value);
        }
      }}
    >
      {LEVEL_FILTERS.map((option) => (
        <option key={option} value={option}>
          {option === 'all' ? 'All levels' : option[0]?.toUpperCase() + option.slice(1)}
        </option>
      ))}
    </select>
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={TOOL}
      aria-pressed={wrap}
      onClick={() => {
        onWrapChange(!wrap);
      }}
    >
      Wrap
    </Button>
    <CopyButton value={text} label="Copy log" text="Copy" className="h-6" />
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={TOOL}
      aria-label="Download log"
      onClick={() => {
        download(text);
      }}
    >
      <DownloadIcon className="size-3.5" aria-hidden="true" />
      Download
    </Button>
    <Button type="button" variant="outline" size="sm" className={TOOL} onClick={onLatest}>
      <ArrowDownToLineIcon className="size-3.5" aria-hidden="true" />
      Latest
    </Button>
  </div>
);
