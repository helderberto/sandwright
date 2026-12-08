import type { RunStatus } from '#/run-view';

interface Glyph {
  readonly mark: string;
  readonly color: string;
}

// Each status has its own mark, so colour is never the only cue.
export const STATUS_GLYPHS: Readonly<Record<RunStatus, Glyph>> = {
  queued: { mark: '…', color: 'gray' },
  running: { mark: '▶', color: 'cyan' },
  paused: { mark: '‖', color: 'yellow' },
  done: { mark: '✓', color: 'green' },
  incomplete: { mark: '◐', color: 'yellow' },
  blocked: { mark: '?', color: 'magenta' },
  failed: { mark: '✗', color: 'red' },
  stopped: { mark: '■', color: 'red' },
  interrupted: { mark: '!', color: 'red' },
  'not-started': { mark: '○', color: 'gray' },
};
