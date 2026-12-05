import { checkNode, meetsEngine } from './check-node.ts';

describe('meetsEngine', () => {
  it.each([
    ['24.14.0', '>=24.14', true],
    ['24.22.3', '>=24.14', true],
    ['25.0.0', '>=24.14', true],
    ['24.13.9', '>=24.14', false],
    ['22.20.0', '>=24.14', false],
    ['v24.14.1', '>= 24.14.1', true],
    ['24.14.0', '>=24.14.1', false],
  ])('%s against %s is %s', (version, engine, expected) => {
    expect(meetsEngine({ version, engine })).toBe(expected);
  });

  it('gives null for a range it cannot read', () => {
    expect(meetsEngine({ version: '24.14.0', engine: '^24' })).toBeNull();
  });
});

describe('checkNode', () => {
  it('passes a Node that meets the engine', () => {
    expect(checkNode({ version: '24.22.3', engine: '>=24.14' })).toEqual({
      id: 'node',
      label: 'Node',
      status: 'ok',
      detail: '24.22.3',
      fix: null,
    });
  });

  it('fails an older Node, naming the version to install', () => {
    expect(checkNode({ version: '22.1.0', engine: '>=24.14' })).toMatchObject({
      status: 'fail',
      detail: '22.1.0 is too old: sandwright needs >=24.14',
      fix: 'install Node 24.14 or later',
    });
  });

  it('warns when the engine is missing or unreadable', () => {
    expect(checkNode({ version: '24.22.3', engine: null })).toMatchObject({ status: 'warn' });
    expect(checkNode({ version: '24.22.3', engine: '^24' })).toMatchObject({ status: 'warn' });
  });
});
