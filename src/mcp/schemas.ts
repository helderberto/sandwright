import { z } from 'zod';
import { DEFAULT_EXTRA_ITERATIONS, NOTE_CAP } from '#/actions';
import { ITERATIONS_MAX, LOG_LINES } from '#/dashboard';
import { RUN_ID_PATTERN } from '#/run-state';
import { RUN_STATUS } from '#/shared';
import {
  DIFF_BYTES,
  MAX_ID_LENGTH,
  MAX_PATH_LENGTH,
  NEEDS_ATTENTION,
  RUN_LIMIT,
} from './constants.ts';

const runId = z
  .string()
  .min(1)
  .max(MAX_ID_LENGTH)
  .regex(RUN_ID_PATTERN, 'A run id: letters, digits, dots, dashes and underscores')
  .describe('The run id or short id, as list_runs returns them, or a prefix that matches one run.');

const repo = z.string().min(1).max(MAX_PATH_LENGTH);

export const LIST_RUNS_INPUT = {
  status: z
    .enum([...Object.values(RUN_STATUS), NEEDS_ATTENTION])
    .optional()
    .describe(
      `Only runs with this status. ${NEEDS_ATTENTION} means what the dashboard's Needs attention shows: the latest run of each task that failed, was incomplete or blocked, stopped or interrupted, unless resolved or superseded by a later run that is done.`,
    ),
  repo: repo
    .optional()
    .describe("Only runs in this repo: its folder name (such as 'app') or its path."),
  limit: z
    .number()
    .int()
    .min(1)
    .max(RUN_LIMIT.max)
    .optional()
    .describe(`The most runs to return, newest first. Default ${RUN_LIMIT.default}.`),
};

export const RUN_ID_INPUT = { id: runId };

export const READ_LOG_INPUT = {
  id: runId,
  lines: z
    .number()
    .int()
    .min(1)
    .max(LOG_LINES.max)
    .optional()
    .describe(`How many lines from the end of the log. Default ${LOG_LINES.default}.`),
};

export const GET_DIFF_INPUT = {
  id: runId,
  maxBytes: z
    .number()
    .int()
    .min(1)
    .max(DIFF_BYTES.max)
    .optional()
    .describe(`The most bytes of unified diff to return. Default ${DIFF_BYTES.default}.`),
};

export const DOCTOR_INPUT = {
  repo: repo
    .optional()
    .describe(
      "A repo to check too, by path. Default: the server's working folder, if it is a git repo.",
    ),
};

export const BATCH_ID_INPUT = {
  batchId: z
    .string()
    .min(1)
    .max(MAX_ID_LENGTH)
    .regex(RUN_ID_PATTERN, 'A batch id: letters, digits, dots, dashes and underscores')
    .describe("The batch id, as list_runs returns it in a run's batchId."),
};

export const CONTINUE_INPUT = {
  id: runId,
  iterations: z
    .number()
    .int()
    .min(1)
    .max(ITERATIONS_MAX)
    .optional()
    .describe(`How many more agent passes the run gets. Default ${DEFAULT_EXTRA_ITERATIONS}.`),
  note: z
    .string()
    .min(1)
    .max(NOTE_CAP)
    .optional()
    .describe("Guidance from the user for the agent's next pass, in their words."),
};

export const DISCARD_INPUT = {
  id: runId,
  confirm: z
    .boolean()
    .optional()
    .describe(
      'Leave out to see what would be lost. true deletes it: only after the user saw that and agreed.',
    ),
};

export const RUN_PROMPT_ARGS = {
  run: z
    .string()
    .min(1)
    .max(MAX_ID_LENGTH)
    .describe('The run: its id, its name, or its issue number, such as #42.'),
};
