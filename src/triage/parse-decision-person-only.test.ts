import { parseDecision } from './parse-decision.ts';

const tagged = (value: object) => `<triage-decision>${JSON.stringify(value)}</triage-decision>`;

describe('parseDecision, criteria a sandbox cannot check', () => {
  it('keeps each with its automated form, or the reason only a person can check it', () => {
    const decision = parseDecision(
      tagged({
        verdict: 'agent-ready',
        reason: 'Clear',
        personOnly: [
          { criterion: 'Works on macOS', automated: 'A CI job on a macOS runner' },
          { criterion: 'The notification looks right', reason: 'Needs a person to look at it' },
        ],
      }),
    );

    expect(decision.personOnly).toEqual([
      { criterion: 'Works on macOS', automated: 'A CI job on a macOS runner' },
      { criterion: 'The notification looks right', reason: 'Needs a person to look at it' },
    ]);
  });

  it('drops an entry with neither an automated form nor a reason', () => {
    const decision = parseDecision(
      tagged({
        verdict: 'agent-ready',
        reason: 'Clear',
        personOnly: [{ criterion: 'Looks good' }, 'text', { automated: 'x' }],
      }),
    );

    expect(decision).toEqual({ verdict: 'agent-ready', reason: 'Clear' });
  });
});
