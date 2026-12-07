import type { Skill, SkillAsk } from './types.ts';

const FRONTMATTER = /^---\n([\s\S]*?)\n---\n/;

const readFields = (block: string) =>
  new Map(
    block
      .split('\n')
      .map((line) => line.split(/:\s(.*)/s))
      .map(([key = '', value = '']) => [key.trim(), value.trim()] as const),
  );

const required = ({ fields, key }: { fields: ReadonlyMap<string, string>; key: string }) => {
  const value = fields.get(key);
  if (value === undefined || value === '') {
    throw new Error(`The skill's frontmatter has no ${key}`);
  }
  return value;
};

const toAsk = (section: string): SkillAsk => {
  const [heading = '', ...rest] = section.split('\n');
  const body = rest.join('\n').trim();
  return { name: heading.trim(), summary: body.split('\n\n')[0] ?? '', body };
};

// A SKILL.md: frontmatter, then a preamble every ask shares, then one `## <ask>` section per ask.
export const parseSkill = (text: string): Skill => {
  const match = FRONTMATTER.exec(text);
  if (match === null) {
    throw new Error('The skill has no frontmatter');
  }
  const fields = readFields(match[1] ?? '');
  const [preamble = '', ...sections] = text.slice(match[0].length).split(/^## /m);
  return {
    name: required({ fields, key: 'name' }),
    description: required({ fields, key: 'description' }),
    preamble: preamble.trim(),
    asks: sections.map(toAsk),
  };
};
