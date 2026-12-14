import { DEFAULT_LABEL_NAMES as labels } from '#/labels';
import { DECISION_NOTES, disagreementQuestion, PLAN_WAIT } from '#/shared';
import { runRecord } from '#/test-support';
import { blockedComment } from './blocked-comment.ts';
import { blockedMarker, PLAN_PATTERN } from './constants.ts';

describe('blockedComment', () => {
  const record = runRecord({ status: 'blocked', error: 'Which `color` should it use?' });

  it("holds the marker, the agent's reason and how to answer", () => {
    const body = blockedComment({ record, secrets: [], labels });

    expect(body).toContain(blockedMarker(record.id));
    expect(body).toContain('Which ʼcolorʼ should it use?');
    expect(body).toContain('Reply on this issue');
  });

  it('lists the one-word answers when the reviewer and the author disagree', () => {
    const body = blockedComment({
      record: { ...record, error: disagreementQuestion({ findings: [], replies: [], asked: [] }) },
      secrets: [],
      labels,
    });

    expect(body).toContain(`\`${DECISION_NOTES.keepAuthor}\``);
    expect(body).toContain(`\`${DECISION_NOTES.followReviewer}\``);
  });

  it('withholds a reason line that looks like a secret', () => {
    const token = ['sk', 'live', 'f'.repeat(24)].join('_');

    const body = blockedComment({ record: { ...record, error: token }, secrets: [], labels });

    expect(body).not.toContain(token);
  });

  describe('for a plan', () => {
    const plan = runRecord({ status: 'blocked', error: `${PLAN_WAIT}## Approach\n- add it` });

    it('keeps the run marker, shows the plan and says how to approve it', () => {
      const body = blockedComment({ record: plan, secrets: [], labels });

      expect(body).toContain(blockedMarker(plan.id));
      expect(body).toContain('## Approach\n- add it');
      expect(body).toContain('plan-ok');
      expect(body).toContain('reaction');
      expect(body).toContain('no code is written until');
    });

    it('wraps the plan so a later check reads it back', () => {
      const body = blockedComment({ record: plan, secrets: [], labels });

      expect(PLAN_PATTERN.exec(body)?.[1]).toBe('## Approach\n- add it');
    });

    it('withholds a plan line that looks like a secret', () => {
      const token = ['sk', 'live', 'f'.repeat(24)].join('_');

      const body = blockedComment({
        record: { ...plan, error: `${PLAN_WAIT}use ${token}` },
        secrets: [],
        labels,
      });

      expect(body).not.toContain(token);
    });
  });
});
