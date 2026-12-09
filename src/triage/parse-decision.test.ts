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

  it.each(['high', 'low'])('reads a suggested priority %s', (priority) => {
    expect(
      parseDecision(tagged(JSON.stringify({ verdict: 'agent-ready', reason: 'Clear', priority }))),
    ).toEqual({ verdict: 'agent-ready', reason: 'Clear', priority });
  });

  it.each(['normal', 'urgent', 3])('ignores a priority of %j, keeping the decision', (priority) => {
    expect(
      parseDecision(tagged(JSON.stringify({ verdict: 'hitl', reason: 'Account', priority }))),
    ).toEqual({ verdict: 'hitl', reason: 'Account' });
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

describe('parseDecision criteria', () => {
  const tagged = (json: unknown) => `<triage-decision>${JSON.stringify(json)}</triage-decision>`;

  it('keeps proposed criteria, dropping anything that is not text', () => {
    expect(
      parseDecision(
        tagged({
          verdict: 'unclear',
          reason: 'Answered',
          criteria: ['Sorts', 3, '  ', 'Keeps focus'],
        }),
      ),
    ).toEqual({ verdict: 'unclear', reason: 'Answered', criteria: ['Sorts', 'Keeps focus'] });
  });

  it('leaves criteria out when there are none', () => {
    expect(parseDecision(tagged({ verdict: 'unclear', reason: 'Q', criteria: [] }))).toEqual({
      verdict: 'unclear',
      reason: 'Q',
    });
  });
});
