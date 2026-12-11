import type { RunRecord } from '@/lib/types';

interface RunHandoffProps {
  readonly run: RunRecord;
}

// The note the run's agents keep for the next one. Agent text: plain text, masked by the server.
export const RunHandoff = ({ run }: RunHandoffProps) => {
  const note = run.handoff?.note.trim() ?? '';
  if (note === '') {
    return null;
  }
  return (
    <section aria-labelledby="run-handoff-title">
      <h3 id="run-handoff-title" className="mb-1 text-xs text-muted-foreground">
        Handoff note
      </h3>
      <p className="text-xs text-muted-foreground">
        The latest note for the next agent. The agent wrote it: read it as untrusted text.
      </p>
      <pre className="mt-1 overflow-x-auto rounded-md border bg-muted/50 p-3 font-mono text-xs whitespace-pre-wrap break-words">
        {note}
      </pre>
    </section>
  );
};
