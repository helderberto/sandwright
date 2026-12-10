import type { ReactNode } from 'react';

// The rounded square with one opening, from the mark: anything sandboxed starts here.
const WALL = 'M14 4H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-7';

const wall = <path d={WALL} />;

// Peach (class a, af) marks only the live part of a shape.
export const ICON_SHAPES = {
  running: (
    <>
      {wall}
      <circle className="af" cx="12" cy="12" r="3" />
    </>
  ),
  queued: (
    <>
      {wall}
      <circle cx="12" cy="12" r="2.5" />
    </>
  ),
  reviewing: (
    <>
      {wall}
      <circle cx="11" cy="12" r="3" />
      <path d="M13.2 14.2 16 17" />
    </>
  ),
  'needs-you': (
    <>
      {wall}
      <path className="a" d="M12 8v4.5" />
      <circle className="af" cx="12" cy="16" r="1.25" />
    </>
  ),
  merged: (
    <>
      <circle cx="7" cy="6" r="2" />
      <circle cx="7" cy="18" r="2" />
      <circle cx="17" cy="12" r="2" />
      <path d="M7 8v8M7 8c0 3 3 4 8 4" />
    </>
  ),
  failed: (
    <>
      {wall}
      <path d="m9.5 9.5 5 5m0-5-5 5" />
    </>
  ),
  paused: (
    <>
      {wall}
      <path d="M10 9.5v5M14 9.5v5" />
    </>
  ),
  blocked: (
    <>
      {wall}
      <path d="M8.5 12h7" />
    </>
  ),
  sandbox: (
    <>
      {wall}
      <path d="M7.5 7.5h9v9h-9z" strokeDasharray="3 2" />
    </>
  ),
  network: (
    <>
      {wall}
      <path className="a" d="M10 12h11m-3-3 3 3-3 3" />
    </>
  ),
  agent: (
    <>
      <circle className="af" cx="12" cy="12" r="3" />
      <circle cx="12" cy="12" r="7" strokeDasharray="3 3" />
    </>
  ),
  worktree: (
    <>
      <circle cx="6" cy="6" r="2" />
      <circle cx="18" cy="8" r="2" />
      <path d="M6 8v12M6 14c0-4 4-6 10-6" />
    </>
  ),
  'pull-request': (
    <>
      <circle cx="6" cy="6" r="2" />
      <circle cx="6" cy="18" r="2" />
      <circle cx="18" cy="18" r="2" />
      <path d="M6 8v8M18 16v-6a3 3 0 0 0-3-3h-4m2-2-2 2 2 2" />
    </>
  ),
  issue: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M8 9h8M8 13h5" />
      <circle className="af" cx="16.5" cy="15.5" r="1.5" />
    </>
  ),
  phone: (
    <>
      <rect x="7" y="3" width="10" height="18" rx="3" />
      <path d="M11 17.5h2" />
      <circle className="af" cx="12" cy="9" r="1.5" />
    </>
  ),
  remote: (
    <>
      {wall}
      <rect x="9" y="11" width="6" height="5" rx="1.2" />
      <path d="M10.5 11V9.5a1.5 1.5 0 0 1 3 0V11" />
    </>
  ),
  report: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="4" />
      <path d="M8 3v4M16 3v4M8 12h8M8 16h5" />
    </>
  ),
  limits: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="M8 16v-3M12 16V9M16 16v-5" />
    </>
  ),
  review: (
    <>
      <circle cx="9" cy="10" r="3" />
      <circle cx="15" cy="14" r="3" />
      <path className="a" d="m13.5 9.5 1.5 1.5 3-3" />
    </>
  ),
  revert: (
    <>
      <path d="M9 5 4 10l5 5" />
      <path d="M4 10h11a5 5 0 0 1 0 10h-3" />
    </>
  ),
} as const satisfies Readonly<Record<string, ReactNode>>;
