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

  it.each(['ready', 'close'] as const)('reads an empty %s body only', (action) => {
    expect(parseWriteBody({ action, text: '{}' })).toEqual({});
    expect(parseWriteBody({ action, text: '{"other":1}' })).toBeNull();
  });

  it('reads an empty approve body', () => {
    expect(parseWriteBody({ action: 'approve', text: '{}' })).toEqual({});
    expect(parseWriteBody({ action: 'fail', text: '{"note":"Safari"}' })).toEqual({
      note: 'Safari',
    });
    expect(parseWriteBody({ action: 'fail', text: '{"other":1}' })).toBeNull();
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

  it.each(['stop', 'stopBatch', 'retry'] as const)('reads an empty %s body only', (action) => {
    expect(parseWriteBody({ action, text: '{}' })).toEqual({});
    expect(parseWriteBody({ action, text: '{"confirm":true}' })).toBeNull();
  });

  it.each([
    ['{}', {}],
    ['{"iterations":5}', { iterations: 5 }],
    ['{"note":"Use the v2 API"}', { note: 'Use the v2 API' }],
  ])('reads the continue body %s', (text, body) => {
    expect(parseWriteBody({ action: 'continue', text })).toEqual(body);
  });

  it.each([
    '{"iterations":0}',
    '{"iterations":1.5}',
    '{"iterations":"5"}',
    '{"iterations":1000}',
    '{"note":5}',
  ])('refuses the continue body %s', (text) => {
    expect(parseWriteBody({ action: 'continue', text })).toBeNull();
  });

  it.each([
    ['{}', { confirm: false }],
    ['{"confirm":false}', { confirm: false }],
    ['{"confirm":true}', { confirm: true }],
  ])('reads the discard body %s', (text, body) => {
    expect(parseWriteBody({ action: 'discard', text })).toEqual(body);
  });

  it.each(['{"confirm":"yes"}', '{"confirm":true,"branch":"main"}'])(
    'refuses the discard body %s',
    (text) => {
      expect(parseWriteBody({ action: 'discard', text })).toBeNull();
    },
  );
});
