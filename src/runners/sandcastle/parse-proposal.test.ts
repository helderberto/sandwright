import { parseProposal } from './parse-proposal.ts';

describe('parseProposal', () => {
  it("reads the proposal from the agent's last message", () => {
    const stdout =
      'Done.\n<proposal>\nIn `.github/workflows/ci.yml`, set `timeout-minutes: 30`.\n</proposal>';

    expect(parseProposal(stdout)).toBe('In `.github/workflows/ci.yml`, set `timeout-minutes: 30`.');
  });

  it('keeps the last proposal when the agent printed more than one', () => {
    expect(parseProposal('<proposal>first</proposal> then <proposal>second</proposal>')).toBe(
      'second',
    );
  });

  it('is null without a proposal, or with an empty one', () => {
    expect(parseProposal('Done.')).toBeNull();
    expect(parseProposal('<proposal>  </proposal>')).toBeNull();
  });
});
