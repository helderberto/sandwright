export interface SkillAsk {
  readonly name: string;
  readonly summary: string;
  readonly body: string;
}

export interface Skill {
  readonly name: string;
  readonly description: string;
  // Rules every ask follows, before the first ask.
  readonly preamble: string;
  readonly asks: readonly SkillAsk[];
}
