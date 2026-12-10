import { COMMAND_SPECS } from './command-specs.ts';
import { MORE_SPECS } from './command-specs-more.ts';

describe('MORE_SPECS', () => {
  it('ends the command list, after the first specs', () => {
    expect(COMMAND_SPECS.slice(-MORE_SPECS.length)).toEqual(MORE_SPECS);
    expect(MORE_SPECS.map(({ name }) => name)).toContain('clean');
  });
});
