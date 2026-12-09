import { filterByLevel, logLevel } from './log-level';

describe('logLevel', () => {
  it.each([
    ['Reading the code.', 'info'],
    ['warning: deprecated API', 'warning'],
    ['WARN something', 'warning'],
    ['Error: boom', 'error'],
    ['sandwright: exit 1: npm test', 'error'],
    ['1 failed', 'error'],
    ['sandwright: exit 0: npm test', 'info'],
  ] as const)('reads %j as %s', (line, level) => {
    expect(logLevel(line)).toBe(level);
  });
});

describe('filterByLevel', () => {
  const lines = ['fine', 'warning: x', 'Error: y'];

  it('keeps every line for all', () => {
    expect(filterByLevel({ lines, level: 'all' })).toEqual(lines);
  });

  it('keeps only the chosen level', () => {
    expect(filterByLevel({ lines, level: 'warning' })).toEqual(['warning: x']);
  });
});
