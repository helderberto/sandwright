import type { Section } from '#/session-hook';
import type { Job } from '#/shared';

import { findingLine } from './review-prompt.ts';

type SectionsJob = Pick<Job, 'issue' | 'promptArgs' | 'findings'>;

const issueSections = (job: SectionsJob): readonly Section[] => {
  if (job.issue === null) {
    return [];
  }
  const body = job.promptArgs.ISSUE_BODY ?? '';
  const heading = `#${job.issue.number} ${job.issue.title}`;
  return [{ title: 'The issue', text: body === '' ? heading : `${heading}\n\n${body}` }];
};

const notesSections = ({ findings = [] }: SectionsJob): readonly Section[] =>
  findings.length === 0
    ? []
    : [{ title: 'Notes for the next pass', text: findings.map(findingLine).join('\n') }];

// The context SessionStart adds, worked out on the host. The hook reads the note itself.
export const sessionSections = (job: SectionsJob): readonly Section[] => [
  ...issueSections(job),
  ...notesSections(job),
];
