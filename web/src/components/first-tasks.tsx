import { Button } from '@/components/ui/button';
import type { SetupIssue, SetupStatus } from '@/lib/project-setup';

interface IssueLinkProps {
  readonly issue: SetupIssue;
}

const IssueLink = ({ issue }: IssueLinkProps) => (
  <a
    href={issue.url}
    target="_blank"
    rel="noreferrer"
    className="min-w-0 flex-1 truncate underline-offset-2 hover:underline"
  >
    #{issue.number} {issue.title}
  </a>
);

interface FirstTasksProps {
  readonly status: SetupStatus;
  readonly onLabel: (number: number) => void;
  readonly onTriage: () => void;
  readonly busy?: boolean;
}

// What gets the new project's first run going: ready issues, or ones to hand over.
export const FirstTasks = ({ status, onLabel, onTriage, busy = false }: FirstTasksProps) => {
  const { ready, unlabelled, watched } = status;
  return (
    <section aria-labelledby="first-tasks" className="flex flex-col gap-2 text-sm">
      <h3 id="first-tasks" className="font-medium">
        First tasks
      </h3>
      {ready.length > 0 ? (
        <>
          <p className="text-muted-foreground">
            {watched
              ? 'The watch starts these on its own.'
              : 'Start them with sandwright run --issues in the repo.'}
          </p>
          <ul className="flex flex-col gap-1">
            {ready.map((issue) => (
              <li key={issue.number} className="flex">
                <IssueLink issue={issue} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {unlabelled.length > 0 ? (
        <>
          <p className="text-muted-foreground">
            Not sorted yet. Hand one to an agent, or let triage pick what an agent can finish.
          </p>
          <ul className="flex flex-col gap-1">
            {unlabelled.map((issue) => (
              <li key={issue.number} className="flex items-center gap-2">
                <IssueLink issue={issue} />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  aria-label={`Hand #${issue.number} to an agent`}
                  onClick={() => {
                    onLabel(issue.number);
                  }}
                >
                  Ready
                </Button>
              </li>
            ))}
          </ul>
          <Button variant="outline" className="self-start" disabled={busy} onClick={onTriage}>
            {busy ? 'Working…' : 'Sort them with triage'}
          </Button>
        </>
      ) : null}
      {ready.length === 0 && unlabelled.length === 0 ? (
        <p className="text-muted-foreground">
          No open issues yet. Open one on GitHub and label it agent-ready.
        </p>
      ) : null}
    </section>
  );
};
