import { parseWriteBody } from './parse-write-body.ts';

describe('parseWriteBody', () => {
  it.each([
    ['{}', null],
    ['{"reason":null}', null],
    ['{"reason":"  "}', null],
    ['{"reason":" fixed in 0.10.1 "}', 'fixed in 0.10.1'],
  ])('reads the resolve body %s', (text, reason) => {
    expect(parseWriteBody({ action: 'resolve', text })).toEqual({ reason });
  });

  it('reads an empty unresolve body', () => {
    expect(parseWriteBody({ action: 'unresolve', text: '{}' })).toEqual({});
  });

  it.each([
    '',
    'not json',
    'null',
    '[]',
    '"text"',
    '{"reason":1}',
    `{"reason":"${'a'.repeat(501)}"}`,
    '{"reason":"a","runId":"other"}',
    '{"confirm":true}',
  ])('refuses the resolve body %s', (text) => {
    expect(parseWriteBody({ action: 'resolve', text })).toBeNull();
  });

  it('refuses a reason on unresolve', () => {
    expect(parseWriteBody({ action: 'unresolve', text: '{"reason":"a"}' })).toBeNull();
  });
});
