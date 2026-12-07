import type { Section } from '#/session-hook';
import type { Job } from '#/shared';

// The context SessionStart adds, worked out on the host. The hook reads the note itself.
export const sessionSections = (job: Pick<Job, 'issue' | 'promptArgs'>): readonly Section[] => {
  if (job.issue === null) {
    return [];
  }
  const body = job.promptArgs.ISSUE_BODY ?? '';
  const heading = `#${job.issue.number} ${job.issue.title}`;
  return [{ title: 'The issue', text: body === '' ? heading : `${heading}\n\n${body}` }];
};
