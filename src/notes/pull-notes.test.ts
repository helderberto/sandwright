import { NOTES_END, NOTES_START, WITHHELD } from './constants.ts';
import { pullNotes, withPullNotes } from './pull-notes.ts';

const note = [
  '## Decisions',
  '- a map, for O(1) lookups',
  '## Tried and dropped',
  '- a regex: too slow',
].join('\n');

const token = ['sk', 'live', 'f'.repeat(24)].join('_');

describe('pullNotes', () => {
  it('writes decisions, what was dropped, and the latest verdict', () => {
    const section = pullNotes({
      handoff: { note, failedCheck: null },
      reviews: [{ verdict: 'approve', findings: [] }],
      secrets: [],
    });

    expect(section).toContain(NOTES_START);
    expect(section).toContain('## Notes');
    expect(section).toContain('### Decisions\n\n```text\n- a map, for O(1) lookups\n```');
    expect(section).toContain('### Tried and dropped\n\n```text\n- a regex: too slow\n```');
    expect(section).toContain('### Review\n\nRound 1: approve');
    expect(section).toContain(NOTES_END);
  });

  it('withholds a line that looks like a secret', () => {
    const section = pullNotes({
      handoff: { note: `## Decisions\nused ${token}`, failedCheck: null },
      reviews: [],
      secrets: [],
    });

    expect(section).toContain(WITHHELD);
    expect(section).not.toContain(token);
  });

  it('is empty without a note or a review', () => {
    expect(pullNotes({ handoff: null, reviews: [], secrets: [] })).toBe('');
  });
});

describe('withPullNotes', () => {
  const section = `${NOTES_START}\n## Notes\nnew\n${NOTES_END}`;

  it('adds the section to a body without one', () => {
    expect(withPullNotes({ body: 'Closes #7', section })).toBe(`Closes #7\n\n${section}`);
  });

  it('replaces the section a body already has', () => {
    const body = `Closes #7\n\n${NOTES_START}\nold\n${NOTES_END}\n\nBuilt by sandwright.`;

    expect(withPullNotes({ body, section })).toBe(
      `Closes #7\n\n${section}\n\nBuilt by sandwright.`,
    );
  });
});
