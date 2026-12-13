import type { Exec } from '#/exec';
import { endRunComment } from '#/notes';
import { errorMessage } from '#/shared';
import type { ActionDeps } from './types.ts';

// Notes never stop an action: a failed edit is only warned about.
export const createEndComment =
  ({
    gh,
    warn,
  }: {
    gh: (repo: string) => Exec;
    warn: (message: string) => void;
  }): ActionDeps['endComment'] =>
  async ({ record, discarded }) => {
    if (record.issue?.number === undefined) {
      return;
    }
    await endRunComment({
      gh: gh(record.repo),
      record,
      ...(discarded === undefined ? {} : { discarded }),
    }).catch((error: unknown) => {
      warn(`notes: ${errorMessage(error)}`);
    });
  };
