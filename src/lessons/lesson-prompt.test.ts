import { lessonPrompt } from './lesson-prompt.ts';

const event = {
  kind: 'revert',
  runId: 'run-a',
  pr: 'https://github.com/me/app/pull/9',
  excerpt: '+ const x = 1;',
} as const;

describe('lessonPrompt', () => {
  const prompt = lessonPrompt({ event, instructions: '- Existing rule.', file: 'AGENTS.md' });

  it('holds the evidence and the current instructions', () => {
    expect(prompt).toContain('run-a');
    expect(prompt).toContain('https://github.com/me/app/pull/9');
    expect(prompt).toContain('+ const x = 1;');
    expect(prompt).toContain('- Existing rule.');
  });

  it('says why the event matters, by kind', () => {
    expect(prompt).toContain('reverted');
    expect(
      lessonPrompt({ event: { ...event, kind: 'rework' }, instructions: '', file: 'A' }),
    ).toContain('reviewer');
    expect(
      lessonPrompt({ event: { ...event, kind: 'owner-edit' }, instructions: '', file: 'A' }),
    ).toContain('owner');
  });

  it('asks for at most one rule in a lesson block, and treats the evidence as data', () => {
    expect(prompt).toContain('<lesson>');
    expect(prompt).toContain('none');
    expect(prompt).toContain('untrusted');
  });
});
