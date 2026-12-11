export type RunStatus = 'running' | 'merged' | 'needs you' | 'queued' | 'failed';

const CLASS: Record<RunStatus, string> = {
  running: 'st st--running',
  merged: 'st st--merged',
  'needs you': 'st st--needs',
  queued: 'st st--queued',
  failed: 'st st--failed',
};

interface ShapeProps {
readonly status: RunStatus
}

function Shape({ status }: ShapeProps) {
  switch (status) {
    case 'running':
      return (
        <>
          <circle cx="8" cy="8" r="3.2" fill="currentColor" />
          <circle
            className="pulse"
            cx="8"
            cy="8"
            r="6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.25"
            opacity=".5"
          />
        </>
      );
    case 'merged':
      return (
        <>
          <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path
            d="m5 8.2 2.2 2.2L11 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      );
    case 'needs you':
      return <path d="M8 1.5 14.5 8 8 14.5 1.5 8Z" fill="currentColor" />;
    case 'queued':
      return (
        <circle
          cx="8"
          cy="8"
          r="5.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="2.2 2"
        />
      );
    case 'failed':
      return (
        <path
          d="m3.5 3.5 9 9m0-9-9 9"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      );
  }
}

interface StatusProps {
readonly status: RunStatus
}

export function Status({ status }: StatusProps) {
  return (
    <span className={CLASS[status]}>
      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
        <Shape status={status} />
      </svg>
      {status}
    </span>
  );
}
