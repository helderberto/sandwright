import { makeRun } from '@/test-support/make-run';

import type { RunRecord } from './types';
import {
  PAGE_SIZE_KEY,
  PAGE_SIZES,
  pageRuns,
  parsePageSize,
  readPageSize,
  writePageSize,
  type PageSizeStorage,
} from './page-runs';

const at = (minute: number): string => new Date(Date.UTC(2026, 0, 10, 10, minute)).toISOString();

const done = (count: number): readonly RunRecord[] =>
  Array.from({ length: count }, (_, index) =>
    makeRun({ id: `d${index}`, batchId: `b${index}`, status: 'done', queuedAt: at(index) }),
  );

const ids = (runs: readonly RunRecord[]): readonly string[] => runs.map((run) => run.id);

const memoryStorage = (): PageSizeStorage => {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
};

describe('pageRuns', () => {
  it('shows every run when they fit the limit', () => {
    const runs = done(3);

    expect(pageRuns({ runs, limit: 50 })).toEqual({ shown: runs, hidden: 0 });
  });

  it('shows the newest finished runs up to the limit, and counts the rest', () => {
    const page = pageRuns({ runs: done(5), limit: 2 });

    expect(ids(page.shown)).toEqual(['d3', 'd4']);
    expect(page.hidden).toBe(3);
  });

  it('keeps the runs in the order given', () => {
    const runs = done(4).toReversed();

    expect(ids(pageRuns({ runs, limit: 2 }).shown)).toEqual(['d3', 'd2']);
  });

  it('never hides a running, queued or paused run', () => {
    const active = (['running', 'queued', 'paused'] as const).map((status, index) =>
      makeRun({ id: status, batchId: status, status, queuedAt: at(index - 60) }),
    );

    const page = pageRuns({ runs: [...active, ...done(3)], limit: 1 });

    expect(ids(page.shown)).toEqual(['running', 'queued', 'paused', 'd2']);
    expect(page.hidden).toBe(2);
  });

  it('never hides a run that needs attention', () => {
    const failed = makeRun({ id: 'old-fail', status: 'failed', queuedAt: at(-60) });

    const page = pageRuns({ runs: [failed, ...done(3)], limit: 1 });

    expect(ids(page.shown)).toEqual(['old-fail', 'd2']);
  });

  it('shows more as the limit grows', () => {
    expect(ids(pageRuns({ runs: done(5), limit: 4 }).shown)).toEqual(['d1', 'd2', 'd3', 'd4']);
  });
});

describe('page size', () => {
  it('offers 50, 100, 200 and 500', () => {
    expect(PAGE_SIZES).toEqual([50, 100, 200, 500]);
  });

  it('parses an offered size, and falls back to 50', () => {
    expect(parsePageSize('200')).toBe(200);
    expect(parsePageSize('7')).toBe(50);
    expect(parsePageSize(null)).toBe(50);
  });

  it('keeps the choice in storage', () => {
    const storage = memoryStorage();

    writePageSize(() => storage, 500);

    expect(storage.getItem(PAGE_SIZE_KEY)).toBe('500');
    expect(readPageSize(() => storage)).toBe(500);
  });

  it('falls back to 50 when storage is blocked', () => {
    const blocked = (): PageSizeStorage => {
      throw new Error('The operation is insecure.');
    };

    expect(readPageSize(blocked)).toBe(50);
    expect(() => {
      writePageSize(blocked, 100);
    }).not.toThrow();
  });
});
