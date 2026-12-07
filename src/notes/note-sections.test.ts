import { noteSection } from './note-sections.ts';

const note = [
  '# Handoff',
  '',
  '## Done',
  '- parser works',
  '',
  '## Tried and dropped',
  '- a regex: too slow',
  '',
  '## Open questions',
  '- which limit?',
].join('\n');

describe('noteSection', () => {
  it('reads a section under its heading, up to the next one', () => {
    expect(noteSection({ note, name: 'Tried and dropped' })).toBe('- a regex: too slow');
  });

  it('matches the name in any case', () => {
    expect(noteSection({ note, name: 'open questions' })).toBe('- which limit?');
  });

  it('reads a bold list label as a section, with its text on the same line', () => {
    const bold = '- **Decisions**: chose a map\n- **Next**: tests';

    expect(noteSection({ note: bold, name: 'Decisions' })).toBe('chose a map');
  });

  it('is empty when the note has no such section', () => {
    expect(noteSection({ note, name: 'Decisions' })).toBe('');
  });
});
