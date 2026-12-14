import { numbersOf } from './numbers-of.ts';
import type { Running } from './types.ts';

const never = new Promise<never>(() => undefined);
const running: readonly Running<string>[] = [
  { task: { kind: 'issue', number: 3, areas: [] }, settled: never },
  { task: { kind: 'pull', number: 21, head: 'h', issues: [] }, settled: never },
  { task: { kind: 'lesson' }, settled: never },
];

describe('numbersOf', () => {
  it('lists the numbers of one kind of running task', () => {
    expect(numbersOf({ running, kind: 'issue' })).toEqual([3]);
    expect(numbersOf({ running, kind: 'pull' })).toEqual([21]);
  });
});
