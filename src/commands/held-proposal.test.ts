import { heldProposal } from './held-proposal.ts';

const issue = { number: 7, title: 'Sort' };

describe('heldProposal', () => {
  it('asks a person to push the branch of an issue run', () => {
    const report = heldProposal({ job: { brief: '', branch: 'b', issue, pull: null } });

    expect(report).toMatchObject({
      pr: expect.objectContaining({ message: expect.stringContaining('push it yourself') }),
    });
  });

  it('asks a person to merge the branch of a brief run', () => {
    const report = heldProposal({ job: { brief: '/p.md', branch: 'b', issue: null, pull: null } });

    expect(report).toMatchObject({
      merge: expect.objectContaining({ message: expect.stringContaining('merge it yourself') }),
    });
  });
});
