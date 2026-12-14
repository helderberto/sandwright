import { ExternalLinkIcon } from 'lucide-react';

import { worktreePath } from '#/run-view';
import type { RunRecord } from '@/lib/types';

import { Path, Row } from './detail-row';

interface ExternalProps {
  readonly href: string;
  readonly children: string;
}

const External = ({ href, children }: ExternalProps) => (
  <a
    href={href}
    target="_blank"
    rel="noreferrer"
    className="inline-flex items-center gap-1 text-primary underline-offset-4 hover:underline"
  >
    {children}
    <ExternalLinkIcon className="size-3" aria-hidden="true" />
  </a>
);

interface RunSubjectProps {
  readonly run: RunRecord;
}

// What the run works on, for the drawer's header: its issue, linked, or its brief.
export const RunSubject = ({ run }: RunSubjectProps) => {
  if (run.issue === null) {
    return 'brief';
  }
  const text = `issue #${run.issue.number}`;
  return run.issueUrl === null ? (
    text
  ) : (
    <a
      href={run.issueUrl}
      target="_blank"
      rel="noreferrer"
      className="rounded-sm text-primary underline underline-offset-4"
    >
      {text}
    </a>
  );
};

interface RunLinksProps {
  readonly run: RunRecord;
}

export const RunLinks = ({ run }: RunLinksProps) => (
  <dl className="flex flex-col">
    {run.issue === null || run.issueUrl === null ? null : (
      <Row term="Issue">
        <External href={run.issueUrl}>{`Issue #${run.issue.number}`}</External>
      </Row>
    )}
    {run.prUrl === null ? null : (
      <Row term="PR">
        <External href={run.prUrl}>Pull request</External>
      </Row>
    )}
    {run.evidence === undefined || run.evidence.length === 0 ? null : (
      <Row term="Screenshots">
        <ul className="flex flex-col gap-1">
          {run.evidence.map(({ name }) => {
            const src = `/api/runs/${encodeURIComponent(run.id)}/evidence/${encodeURIComponent(name)}`;
            return (
              <li key={name}>
                <a href={src} target="_blank" rel="noreferrer" aria-label={name}>
                  <img
                    src={src}
                    alt={name}
                    loading="lazy"
                    className="max-h-64 max-w-full rounded-md border"
                  />
                </a>
              </li>
            );
          })}
        </ul>
      </Row>
    )}
    <Row term="Worktree">
      <Path value={worktreePath(run)} copy="Copy worktree path" />
    </Row>
  </dl>
);
