import { isPhase, parseTimeline } from './parse-timeline.ts';

describe('isPhase', () => {
  it('knows the phases, and nothing else', () => {
    expect(isPhase('queued')).toBe(false);
    expect(isPhase('working')).toBe(true);
    expect(isPhase(3)).toBe(false);
  });
});

describe('parseTimeline', () => {
  it('keeps a list of phase entries, dropping extra fields', () => {
    expect(parseTimeline([{ phase: 'working', since: 't', extra: 1 }])).toEqual([
      { phase: 'working', since: 't' },
    ]);
  });

  it('is empty when any entry is malformed, or it is no list', () => {
    expect(
      parseTimeline([
        { phase: 'working', since: 't' },
        { phase: 'nope', since: 't' },
      ]),
    ).toEqual([]);
    expect(parseTimeline('x')).toEqual([]);
  });
});
