import { HANDOFF_NOTE, handoffPrompt, withNoteAsk } from './handoff-prompt.ts';

describe('withNoteAsk', () => {
  it('asks the agent to commit after each step and keep the note', () => {
    const prompt = withNoteAsk('Fix the login.\n');

    expect(prompt.startsWith('Fix the login.\n\n## Your context has a limit')).toBe(true);
    expect(prompt).toContain('Commit after each step');
    expect(prompt).toContain(HANDOFF_NOTE);
  });
});

describe('handoffPrompt', () => {
  const prompt = handoffPrompt({
    task: 'Fix the login.',
    checks: ['npm test'],
    state: { note: 'Next: {{the form}}', log: 'a1b2c3d fix: trim the email', status: '' },
  });

  it('holds the task, the checks, the note, the git log and the status', () => {
    expect(prompt).toContain('Fix the login.');
    expect(prompt).toContain('`npm test`');
    expect(prompt).toContain('a1b2c3d fix: trim the email');
    expect(prompt).toContain('Start with `git status`');
  });

  it('keeps the note inert, and says when a part is empty', () => {
    expect(prompt).toContain('Next: { {the form} }');
    expect(prompt).toContain('```text\n(none)\n```');
  });
});
