import { parseSkill } from './parse-skill.ts';

const SKILL = `---
name: sandwright
description: Answers asks: status and review.
---

# sandwright

Rules for every ask.

## status

What runs.

Group them.

## review

Check the diff.
`;

describe('parseSkill', () => {
  it('reads the frontmatter, the shared preamble and one ask per section', () => {
    expect(parseSkill(SKILL)).toEqual({
      name: 'sandwright',
      description: 'Answers asks: status and review.',
      preamble: '# sandwright\n\nRules for every ask.',
      asks: [
        { name: 'status', summary: 'What runs.', body: 'What runs.\n\nGroup them.' },
        { name: 'review', summary: 'Check the diff.', body: 'Check the diff.' },
      ],
    });
  });

  it('refuses a skill without frontmatter', () => {
    expect(() => parseSkill('# sandwright\n')).toThrow('frontmatter');
  });

  it('refuses frontmatter without a name or description', () => {
    expect(() => parseSkill('---\nname: sandwright\n---\n# sandwright\n')).toThrow('description');
  });
});
