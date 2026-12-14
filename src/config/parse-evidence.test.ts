import { DEFAULT_LABEL_NAMES } from '#/labels';
import { DEFAULT_TEST_FILES } from './constants.ts';
import { parseProjectConfig } from './parse-project-config.ts';

describe('parseProjectConfig, evidence', () => {
  const EMPTY = {
    setup: [],
    beforeRun: [],
    afterRun: [],
    checks: null,
    copyToWorktree: [],
    env: {},
    defaults: {},
    triage: { trustedAuthors: [] },
    failFirst: true,
    testFiles: DEFAULT_TEST_FILES,
    testCommand: null,
    notes: 'issue-and-pr',
    labels: DEFAULT_LABEL_NAMES,
    holdPaths: [],
  };

  it('reads the evidence command with its widths and themes', () => {
    expect(
      parseProjectConfig({
        evidence: { command: 'pnpm evidence', widths: [360, 1280], themes: ['light', 'dark'] },
      }),
    ).toEqual({
      ...EMPTY,
      evidence: { command: 'pnpm evidence', widths: [360, 1280], themes: ['light', 'dark'] },
    });
  });

  it('gives the evidence command one width and the light theme unless told otherwise', () => {
    expect(parseProjectConfig({ evidence: { command: 'pnpm evidence' } })).toEqual({
      ...EMPTY,
      evidence: { command: 'pnpm evidence', widths: [1280], themes: ['light'] },
    });
  });

  it('rejects an evidence entry that is not a command, a list of widths or known themes', () => {
    expect(() => parseProjectConfig({ evidence: {} })).toThrow('evidence.command');
    expect(() => parseProjectConfig({ evidence: { command: 'x', widths: [0] } })).toThrow(
      'evidence.widths',
    );
    expect(() => parseProjectConfig({ evidence: { command: 'x', themes: ['sepia'] } })).toThrow(
      'evidence.themes',
    );
    expect(() => parseProjectConfig({ evidence: { command: 'x', size: 1 } })).toThrow('size');
  });
});
