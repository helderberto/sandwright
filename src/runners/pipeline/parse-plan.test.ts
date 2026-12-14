import { NO_PLAN, parsePlan, PLAN_CAP } from './parse-plan.ts';

describe('parsePlan', () => {
  it('reads the plan after the last <plan>, keeping its lines', () => {
    expect(parsePlan('Looked around.\n<plan>\n## Approach\n- one\n</plan>\nBye.')).toBe(
      '## Approach\n- one',
    );
  });

  it('keeps the last plan when the agent printed more than one', () => {
    expect(parsePlan('<plan>first</plan>\n<plan>second</plan>')).toBe('second');
  });

  it('reads to the end of the output when the tag never closes', () => {
    expect(parsePlan('<plan>\nonly this')).toBe('only this');
  });

  it('says no plan was given for an empty one', () => {
    expect(parsePlan('<plan>  </plan>')).toBe(NO_PLAN);
  });

  it('cuts a long plan short', () => {
    expect(parsePlan(`<plan>${'a'.repeat(PLAN_CAP + 500)}</plan>`)).toHaveLength(PLAN_CAP);
  });
});
