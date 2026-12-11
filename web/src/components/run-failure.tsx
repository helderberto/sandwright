import { AlertCircleIcon } from 'lucide-react';

import { claudeBlock } from '@/lib/claude-block';
import { nextStep, type NextStep } from '#/run-view';
import type { RunRecord } from '@/lib/types';

import { CopyButton } from './copy-button';
import { RunErrorCause } from './run-error-cause';

interface ErrorBoxProps {
  readonly run: RunRecord;
  readonly error: string;
}

const ErrorBox = ({ run, error }: ErrorBoxProps) => (
  <div
    role="alert"
    className="flex gap-2.5 rounded-lg border border-status-failed/30 bg-status-failed/8 p-3 text-sm text-status-failed"
  >
    <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
    <RunErrorCause run={run} />
    <CopyButton value={error} label="Copy error" className="-mt-1 -mr-1 shrink-0" />
  </div>
);

interface NextStepViewProps {
  readonly step: NextStep;
}

const NextStepView = ({ step }: NextStepViewProps) => (
  <section aria-label="Next step" className="flex flex-col gap-1.5">
    <h3 className="text-sm font-semibold">
      Next step
      <span className="ml-2 text-xs font-normal text-muted-foreground">{step.hint}</span>
    </h3>
    <ul className="flex flex-col gap-1">
      {step.commands.map((command) => (
        <li key={command} className="flex items-center gap-1 rounded-md border bg-muted pl-2.5">
          <code className="min-w-0 flex-1 truncate font-mono text-[0.8125rem]">{command}</code>
          <CopyButton value={command} label={`Copy ${command}`} />
        </li>
      ))}
    </ul>
  </section>
);

interface RunFailureProps {
  readonly run: RunRecord;
  readonly lines: readonly string[];
}

// What went wrong with a run, and the commands to act on it. It only copies text.
export const RunFailure = ({ run, lines }: RunFailureProps) => {
  const step = nextStep(run);
  if (run.error === null && step === null) {
    return null;
  }
  return (
    <div className="flex flex-col gap-3">
      {run.error === null ? null : <ErrorBox run={run} error={run.error} />}
      {step === null ? null : <NextStepView step={step} />}
      {step === null ? null : (
        <CopyButton
          value={claudeBlock({ run, lines })}
          label="Copy for Claude"
          text="Copy for Claude"
          className="self-start"
        />
      )}
    </div>
  );
};
