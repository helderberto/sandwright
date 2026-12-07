import type { Skill, SkillAsk } from '#/skill';
import { RUN_ASKS } from './constants.ts';
import { RUN_PROMPT_ARGS } from './schemas.ts';

interface PromptArgs {
  readonly run?: string;
}

const askText = ({ skill, ask }: { skill: Skill; ask: SkillAsk }) =>
  `${skill.preamble}\n\n## ${ask.name}\n\n${ask.body}`;

// One MCP prompt per ask of the skill, built from its text so the two can't drift.
export const skillPrompts = (skill: Skill) =>
  skill.asks.map((ask) => ({
    name: ask.name,
    title: `${skill.name}: ${ask.name}`,
    description: ask.summary,
    argsSchema: RUN_ASKS.includes(ask.name) ? RUN_PROMPT_ARGS : {},
    text: ({ run }: PromptArgs) =>
      run === undefined
        ? askText({ skill, ask })
        : `${askText({ skill, ask })}\n\nThe run or issue: ${run}`,
  }));
