import { ChevronRightIcon } from 'lucide-react';
import { useState } from 'react';

import type { LogStep } from '@/lib/log-steps';
import { cn } from '@/lib/utils';

type ToolStep = Extract<LogStep, { kind: 'tool' }>;
type CheckStep = Extract<LogStep, { kind: 'check' }>;

const Tool = ({ step }: { readonly step: ToolStep }) => {
  const [open, setOpen] = useState(false);
  if (!step.folded) {
    return (
      <p className="break-words whitespace-pre-wrap">
        <span className="text-[#d9a46c]">{step.name}</span> {step.args}
      </p>
    );
  }
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        className="flex w-full min-w-0 items-baseline gap-1 rounded-sm text-left hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
        onClick={() => {
          setOpen(!open);
        }}
      >
        <ChevronRightIcon
          className={cn('size-3 shrink-0 self-center transition-transform', open && 'rotate-90')}
          aria-hidden="true"
        />
        <span className="min-w-0 truncate">
          <span className="text-[#d9a46c]">{step.name}</span> {open ? null : step.summary}
        </span>
      </button>
      {open ? <pre className="mt-1 break-words whitespace-pre-wrap">{step.args}</pre> : null}
    </div>
  );
};

const checkResult = (step: CheckStep) => {
  if (step.exitCode === null) {
    return 'running';
  }
  return step.exitCode === 0 ? 'passed' : `failed, exit ${step.exitCode}`;
};

const Check = ({ step }: { readonly step: CheckStep }) => (
  <div
    className={cn(
      'rounded-md border-l-2 bg-white/5 py-1 pl-2',
      step.exitCode === 0 ? 'border-[#8fc79a]' : 'border-[#f28b7f]',
      step.exitCode === null && 'border-[#b3a797]',
    )}
  >
    <p className="font-semibold">{`Check ${step.command}: ${checkResult(step)}`}</p>
    {step.output === '' ? null : (
      <pre className="mt-1 break-words whitespace-pre-wrap text-[#b3a797]">{step.output}</pre>
    )}
  </div>
);

const Step = ({ step }: { readonly step: LogStep }) => {
  switch (step.kind) {
    case 'status':
      return <p className="text-[#b3a797]">{step.text}</p>;
    case 'agent':
      return <p className="font-sans break-words whitespace-pre-wrap">{step.text}</p>;
    case 'tool':
      return <Tool step={step} />;
    case 'check':
      return <Check step={step} />;
  }
};

export const LogStepsView = ({ steps }: { readonly steps: readonly LogStep[] }) => (
  <ol className="flex flex-col gap-1.5">
    {steps.map((step, index) => (
      <li key={`${step.kind}-${String(index)}`}>
        <Step step={step} />
      </li>
    ))}
  </ol>
);
