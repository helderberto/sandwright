import { RUN_STATUS, type RunRecord } from '#/shared';

export const hasBlockedRun = ({
  records,
  issue,
  except,
}: {
  records: readonly RunRecord[];
  issue: number;
  except?: string;
}): boolean =>
  records.some(
    (record) =>
      record.id !== except &&
      record.issue?.number === issue &&
      record.status === RUN_STATUS.blocked &&
      record.resolvedAt === null,
  );
