import type { AgentStreamEvent } from '@ai-hero/sandcastle';
import type { Job, TrackActivity } from '#/shared';
import { activityOf } from './agent-activity.ts';

// Logs to the job's file. Each line the agent prints marks it active, and may name its latest step.
export const streamLogging = ({
  job,
  trackActivity,
  read,
}: {
  job: Pick<Job, 'logPath'>;
  trackActivity: TrackActivity;
  read?: (event: AgentStreamEvent) => void;
}) => ({
  type: 'file' as const,
  path: job.logPath,
  onAgentStreamEvent: (event: AgentStreamEvent) => {
    read?.(event);
    if (event.type === 'raw') {
      trackActivity(activityOf(event.line));
    }
  },
});
