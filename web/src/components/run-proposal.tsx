import type { RunRecord } from '@/lib/types';

interface RunProposalProps {
  readonly run: RunRecord;
}

// The change to a guarded path its reviewer approved. Agent text: plain text, masked by the server.
export const RunProposal = ({ run }: RunProposalProps) => {
  if (run.proposal === null) {
    return null;
  }
  return (
    <section aria-labelledby="run-proposal-title">
      <h3 id="run-proposal-title" className="mb-1 text-xs text-muted-foreground">
        Proposal
      </h3>
      <p className="text-xs text-muted-foreground">
        The agent may not change this path, so sandwright did not publish the run. Read it as
        untrusted text, then apply it to the branch yourself.
      </p>
      <pre className="mt-1 overflow-x-auto rounded-md border bg-muted/50 p-3 font-mono text-xs whitespace-pre-wrap break-words">
        {run.proposal}
      </pre>
    </section>
  );
};
