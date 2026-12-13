import { tightensSuppressions } from './tightens-suppressions.ts';

const file = (entries: Readonly<Record<string, Readonly<Record<string, number>>>>) =>
  JSON.stringify(
    Object.fromEntries(
      Object.entries(entries).map(([path, rules]) => [
        path,
        Object.fromEntries(Object.entries(rules).map(([rule, count]) => [rule, { count }])),
      ]),
    ),
    null,
    2,
  );

const BEFORE = file({ 'a.ts': { 'no-x': 2, 'no-y': 1 }, 'b.ts': { 'no-x': 3 } });

describe('tightensSuppressions', () => {
  it.each([
    ['a file entry removed', file({ 'a.ts': { 'no-x': 2, 'no-y': 1 } })],
    ['a rule removed', file({ 'a.ts': { 'no-x': 2 }, 'b.ts': { 'no-x': 3 } })],
    ['a count lowered', file({ 'a.ts': { 'no-x': 1, 'no-y': 1 }, 'b.ts': { 'no-x': 3 } })],
    ['every entry removed', '{}'],
    ['nothing changed', BEFORE],
    ['only the formatting changed', JSON.stringify(JSON.parse(BEFORE))],
  ])('allows %s', (_, after) => {
    expect(tightensSuppressions({ before: BEFORE, after })).toBe(true);
  });

  it.each([
    [
      'a file entry added',
      file({ 'a.ts': { 'no-x': 2, 'no-y': 1 }, 'b.ts': { 'no-x': 3 }, 'c.ts': { 'no-x': 1 } }),
    ],
    ['a rule added', file({ 'a.ts': { 'no-x': 2, 'no-y': 1, 'no-z': 1 }, 'b.ts': { 'no-x': 3 } })],
    ['a count raised', file({ 'a.ts': { 'no-x': 3, 'no-y': 1 }, 'b.ts': { 'no-x': 3 } })],
    ['a rule renamed', file({ 'a.ts': { 'no-w': 2, 'no-y': 1 }, 'b.ts': { 'no-x': 3 } })],
    ['a file renamed', file({ 'c.ts': { 'no-x': 2, 'no-y': 1 }, 'b.ts': { 'no-x': 3 } })],
    [
      'a rule moved to another file',
      file({ 'a.ts': { 'no-x': 2 }, 'b.ts': { 'no-x': 3, 'no-y': 1 } }),
    ],
    ['a count of zero', file({ 'a.ts': { 'no-x': 0, 'no-y': 1 }, 'b.ts': { 'no-x': 3 } })],
    ['a fractional count', file({ 'a.ts': { 'no-x': 1.5, 'no-y': 1 }, 'b.ts': { 'no-x': 3 } })],
    ['an empty entry for a new file', '{"c.ts":{}}'],
    ['invalid JSON', '{"a.ts": '],
    ['an empty file', ''],
    ['an array', '[]'],
    ['null', 'null'],
    ['an entry with another field', '{"a.ts":{"no-x":{"count":1,"extra":true}}}'],
    ['a count as a string', '{"a.ts":{"no-x":{"count":"1"}}}'],
    ['a rule that is not an object', '{"a.ts":{"no-x":1}}'],
    ['a file that is not an object', '{"a.ts":1}'],
  ])('refuses %s', (_, after) => {
    expect(tightensSuppressions({ before: BEFORE, after })).toBe(false);
  });

  it('refuses when the old file is not a valid suppressions file', () => {
    expect(tightensSuppressions({ before: 'nope', after: '{}' })).toBe(false);
    expect(tightensSuppressions({ before: '{"a.ts":1}', after: '{}' })).toBe(false);
  });

  it('refuses an entry named __proto__ the old file lacks', () => {
    const after = '{"a.ts":{"no-x":{"count":2}},"__proto__":{"no-x":{"count":1}}}';

    expect(tightensSuppressions({ before: BEFORE, after })).toBe(false);
  });
});
