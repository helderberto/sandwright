import { readSkill } from '#/skill';
import { NEEDS_ATTENTION } from './constants.ts';
import { TOOLS } from './tools.ts';

const TOOL_LIKE = /`([a-z]+(?:_[a-z]+)+)`/g;

const skillText = async () => {
  const { preamble, asks } = await readSkill();
  return [preamble, ...asks.map(({ body }) => body)].join('\n');
};

describe('the sandwright skill', () => {
  it('names only tools sandwright mcp serves', async () => {
    const named = [...(await skillText()).matchAll(TOOL_LIKE)].map(([, name]) => name);
    const served: readonly string[] = [...Object.keys(TOOLS), NEEDS_ATTENTION];

    expect(named.length).toBeGreaterThan(0);
    expect(named.filter((name) => name !== undefined && !served.includes(name))).toEqual([]);
  });

  it('names every tool sandwright mcp serves', async () => {
    const text = await skillText();

    Object.keys(TOOLS).forEach((name) => {
      expect(text).toContain(`\`${name}\``);
    });
  });
});
