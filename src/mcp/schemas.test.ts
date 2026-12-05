import { z } from 'zod';
import {
  DOCTOR_INPUT,
  GET_DIFF_INPUT,
  LIST_RUNS_INPUT,
  READ_LOG_INPUT,
  RUN_ID_INPUT,
} from './schemas.ts';

const accepts = (shape: z.ZodRawShape, value: unknown) => z.object(shape).safeParse(value).success;

describe('tool input schemas', () => {
  it('limits list_runs to known statuses and 1 to 100 runs', () => {
    expect(accepts(LIST_RUNS_INPUT, {})).toBe(true);
    expect(accepts(LIST_RUNS_INPUT, { status: 'needs_attention', repo: 'app', limit: 100 })).toBe(
      true,
    );
    expect(accepts(LIST_RUNS_INPUT, { status: 'broken' })).toBe(false);
    expect(accepts(LIST_RUNS_INPUT, { limit: 0 })).toBe(false);
    expect(accepts(LIST_RUNS_INPUT, { limit: 101 })).toBe(false);
    expect(accepts(LIST_RUNS_INPUT, { limit: 2.5 })).toBe(false);
    expect(accepts(LIST_RUNS_INPUT, { repo: '' })).toBe(false);
  });

  it('takes only run ids shaped like the ones sandwright writes', () => {
    expect(accepts(RUN_ID_INPUT, { id: 'sandwright-fix-login-20261205-0930' })).toBe(true);
    expect(accepts(RUN_ID_INPUT, { id: '../secret' })).toBe(false);
    expect(accepts(RUN_ID_INPUT, { id: 'a'.repeat(201) })).toBe(false);
    expect(accepts(RUN_ID_INPUT, {})).toBe(false);
  });

  it('limits read_log to 1 to 2000 lines', () => {
    expect(accepts(READ_LOG_INPUT, { id: 'a', lines: 2000 })).toBe(true);
    expect(accepts(READ_LOG_INPUT, { id: 'a', lines: 2001 })).toBe(false);
    expect(accepts(READ_LOG_INPUT, { id: 'a', lines: 0 })).toBe(false);
  });

  it('limits get_diff to 200000 bytes', () => {
    expect(accepts(GET_DIFF_INPUT, { id: 'a', maxBytes: 200_000 })).toBe(true);
    expect(accepts(GET_DIFF_INPUT, { id: 'a', maxBytes: 200_001 })).toBe(false);
    expect(accepts(GET_DIFF_INPUT, { id: 'a', maxBytes: 0 })).toBe(false);
  });

  it('takes an optional repo for doctor', () => {
    expect(accepts(DOCTOR_INPUT, {})).toBe(true);
    expect(accepts(DOCTOR_INPUT, { repo: '/home/me/code/app' })).toBe(true);
    expect(accepts(DOCTOR_INPUT, { repo: 'x'.repeat(4097) })).toBe(false);
  });
});
