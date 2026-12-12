import { parseSwitches } from './parse-switches.ts';

const SWITCH = {
  from: 'claude-code',
  to: 'codex',
  reason: 'plan limit, resets in 3h',
  at: '2026-12-05T10:00:00.000Z',
  afterPass: 2,
};

describe('parseSwitches', () => {
  it('keeps each whole switch', () => {
    expect(parseSwitches([SWITCH, { ...SWITCH, extra: 1 }])).toEqual([SWITCH, SWITCH]);
  });

  it('reads a list that is not one as none', () => {
    expect(parseSwitches('many')).toEqual([]);
  });

  it.each([
    ['an unknown agent', { ...SWITCH, to: 'robot' }],
    ['no reason', { ...SWITCH, reason: undefined }],
    ['no pass count', { ...SWITCH, afterPass: '2' }],
  ])('drops a switch with %s', (_, bad) => {
    expect(parseSwitches([bad, SWITCH])).toEqual([SWITCH]);
  });
});
