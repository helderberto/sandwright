import { lessonDue } from './lesson-due.ts';
import type { Running } from './types.ts';

const going = (kind: 'issue' | 'lesson'): Running<string> => ({
  task: kind === 'issue' ? { kind, number: 1, areas: [] } : { kind },
  settled: new Promise(() => undefined),
});
const input = { running: [], limit: 2, lessonAt: null, pollMs: 1000 };

describe('lessonDue', () => {
  it('is due with a free slot, none going and none started yet', () => {
    expect(lessonDue(input)).toBe(true);
  });

  it('waits for a free slot', () => {
    expect(lessonDue({ ...input, running: [going('issue')], limit: 1 })).toBe(false);
  });

  it('waits while a pass is going', () => {
    expect(lessonDue({ ...input, running: [going('lesson')] })).toBe(false);
  });

  it('waits a poll after the last start', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(10_000);

    expect(lessonDue({ ...input, lessonAt: 9_500 })).toBe(false);
    expect(lessonDue({ ...input, lessonAt: 9_000 })).toBe(true);
  });
});
