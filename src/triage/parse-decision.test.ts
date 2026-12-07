import { MALFORMED_REASON } from './constants.ts';
import { parseDecision } from './parse-decision.ts';

const tagged = (json: string) => `Read the repo.\n<triage-decision>${json}</triage-decision>\n`;

describe('parseDecision', () => {
  it.each([
    ['agent-ready', 'Clear criteria, all in code'],
    ['hitl', 'Someone must create the Stripe account'],
    ['unclear', 'Missing: acceptance criteria, a reproduction'],
  ])('reads a %s decision with its reason', (verdict, reason) => {
    expect(parseDecision(tagged(JSON.stringify({ verdict, reason })))).toEqual({
      verdict,
      reason,
    });
  });

  it('takes the last decision the agent printed', () => {
    const output =
      tagged('{"verdict":"agent-ready","reason":"first"}') +
      tagged('{"verdict":"hitl","reason":"second"}');

    expect(parseDecision(output)).toEqual({ verdict: 'hitl', reason: 'second' });
  });

  it.each([
    ['no decision', 'I think it is fine.'],
    ['invalid JSON', tagged('{verdict: agent-ready}')],
    ['an unknown verdict', tagged('{"verdict":"merge-now","reason":"trust me"}')],
    ['no reason', tagged('{"verdict":"agent-ready"}')],
    ['an empty reason', tagged('{"verdict":"agent-ready","reason":"  "}')],
    ['a list', tagged('[]')],
  ])('treats output with %s as unclear', (_, output) => {
    expect(parseDecision(output)).toEqual({ verdict: 'unclear', reason: MALFORMED_REASON });
  });
});
