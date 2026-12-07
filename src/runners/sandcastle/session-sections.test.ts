import { sessionSections } from './session-sections.ts';

const issue = { number: 7, title: 'Add a flag' };

describe('sessionSections', () => {
  it('gives the issue, with its body, when the run works on one', () => {
    expect(sessionSections({ issue, promptArgs: { ISSUE_BODY: 'It needs a flag.' } })).toEqual([
      { title: 'The issue', text: '#7 Add a flag\n\nIt needs a flag.' },
    ]);
  });

  it('gives the title alone when the body is missing', () => {
    expect(sessionSections({ issue, promptArgs: {} })).toEqual([
      { title: 'The issue', text: '#7 Add a flag' },
    ]);
  });

  it('adds the findings to fix as notes for the next pass', () => {
    const findings = [
      { file: 'src/a.ts', line: 3, problem: 'Off by one.' },
      { file: '', line: null, problem: 'No changes entry.' },
    ];
    expect(sessionSections({ issue, promptArgs: {}, findings })).toEqual([
      { title: 'The issue', text: '#7 Add a flag' },
      {
        title: 'Notes for the next pass',
        text: '- `src/a.ts:3`: Off by one.\n- No changes entry.',
      },
    ]);
  });

  it('skips the notes when there are no findings', () => {
    expect(sessionSections({ issue: null, promptArgs: {}, findings: [] })).toEqual([]);
  });

  it('gives nothing for a run without an issue', () => {
    expect(sessionSections({ issue: null, promptArgs: { ISSUE_BODY: 'x' } })).toEqual([]);
  });
});
