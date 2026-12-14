import { it } from '#/test-support';
import { lastResult, readCases, saveCase, saveResult } from './eval-store.ts';
import type { EvalCase, EvalResult } from './types.ts';

const frozen = (number: number): EvalCase => ({
  issue: { number, title: `Issue ${number}`, body: 'b' },
  base: { sha: 'abc', branch: 'main' },
  outcome: { checksPassed: true, verdict: null, reworkPasses: 0, costUsd: null, durationMs: null },
  sourceRun: 'run',
});

const result = (version: string, at: string): EvalResult => ({
  version,
  at,
  stopped: null,
  cases: [],
});

describe('eval store', () => {
  it('keeps the cases by issue, replacing one frozen again', async ({ tempDir }) => {
    await saveCase({ repo: tempDir, frozen: frozen(2) });
    await saveCase({ repo: tempDir, frozen: frozen(1) });
    await saveCase({ repo: tempDir, frozen: { ...frozen(1), sourceRun: 'newer' } });
    const cases = await readCases(tempDir);
    expect(cases.map(({ issue, sourceRun }) => [issue.number, sourceRun])).toEqual([
      [1, 'newer'],
      [2, 'run'],
    ]);
  });

  it('has no cases before one is frozen', async ({ tempDir }) => {
    expect(await readCases(tempDir)).toEqual([]);
  });

  it('keeps one result per version and time, and finds the latest', async ({ tempDir }) => {
    expect(await lastResult(tempDir)).toBeNull();
    await saveResult({ repo: tempDir, result: result('0.46.0', '2026-12-01T10:00:00.000Z') });
    await saveResult({ repo: tempDir, result: result('0.47.0', '2026-12-05T10:00:00.000Z') });
    await saveResult({ repo: tempDir, result: result('0.46.1', '2026-12-03T10:00:00.000Z') });
    expect((await lastResult(tempDir))?.version).toBe('0.47.0');
  });
});
