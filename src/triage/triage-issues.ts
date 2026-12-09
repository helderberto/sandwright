import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { fetchCandidates } from './fetch-candidates.ts';
import { parseDecision } from './parse-decision.ts';
import { planAction } from './plan-action.ts';
import { triagePrompt } from './triage-prompt.ts';
import type { AskAgent, TriageAction, TriageResult } from './types.ts';

const applyAction = async ({
  gh,
  number,
  action,
}: {
  gh: Exec;
  number: number;
  action: TriageAction;
}) => {
  if (action.label !== null) {
    await gh(['issue', 'edit', String(number), '--add-label', action.label]);
  }
  if (action.comment !== null) {
    await gh(['issue', 'comment', String(number), '--body', action.comment]);
  }
};

const describeAction = ({ label, comment }: TriageAction) => {
  if (label === null) {
    return comment === null ? 'nothing' : 'comment only';
  }
  return comment === null ? `label ${label}` : `label ${label} and comment`;
};

const suggestion = ({ priority }: TriageResult['decision']) =>
  priority === undefined
    ? ''
    : ` Suggests ${priority} priority: add that label yourself if you agree.`;

export const formatResult = ({ issue, decision, action }: TriageResult) =>
  `#${issue.number} ${issue.title} (by ${issue.author}): ${decision.verdict}, ${describeAction(action)}. ${decision.reason}${suggestion(decision)}`;

// One issue at a time, each judged in its own sandbox. The host alone writes to GitHub.
export const triageIssues = async ({
  tools,
  options,
}: {
  tools: { gh: Exec; ask: AskAgent };
  options: { trustedAuthors: readonly string[]; labels: LabelNames; dryRun: boolean };
}): Promise<readonly TriageResult[]> => {
  const { gh, ask } = tools;
  const [owner, issues] = await Promise.all([
    gh(['repo', 'view', '--json', 'owner', '--jq', '.owner.login']),
    fetchCandidates({ gh, labels: options.labels }),
  ]);
  const trusted = [owner.trim(), ...options.trustedAuthors];
  return issues.reduce<Promise<readonly TriageResult[]>>(async (previous, issue) => {
    const done = await previous;
    const decision = parseDecision(await ask(triagePrompt(issue)));
    const action = planAction({ author: issue.author, trusted, decision, labels: options.labels });
    if (!options.dryRun) {
      await applyAction({ gh, number: issue.number, action });
    }
    return [...done, { issue, decision, action }];
  }, Promise.resolve([]));
};
