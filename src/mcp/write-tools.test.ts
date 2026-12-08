import { WRITE_TOOLS } from './write-tools.ts';

describe('WRITE_TOOLS', () => {
  it('tells the agent to act only when the user asks', () => {
    Object.values(WRITE_TOOLS).forEach(({ description, annotations }) => {
      expect(description).toContain('Only when the user asks for it.');
      expect(annotations.readOnlyHint).toBe(false);
    });
  });

  it('tells the agent that discard takes a second call, once the user agrees', () => {
    expect(WRITE_TOOLS.discard_run.description).toContain(
      'call again with confirm: true only once they agree',
    );
  });
});
