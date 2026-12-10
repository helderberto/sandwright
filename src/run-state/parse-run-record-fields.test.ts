import { runRecord } from '#/test-support';
import { parseRunRecord } from './parse-run-record.ts';

const record = runRecord();

describe('parseRunRecord, needsYou', () => {
  it('keeps the criteria, dropping what is not a string', () => {
    expect(parseRunRecord({ ...record, needsYou: ['a', 3, 'b'] })?.needsYou).toEqual(['a', 'b']);
  });

  it('is empty in a record written before it', () => {
    expect(parseRunRecord({ ...record, needsYou: undefined })?.needsYou).toEqual([]);
  });
});

describe('parseRunRecord, malformed fields', () => {
  it.each([
    ['base', { base: { branch: 'main' } }],
    ['batch', { batch: { position: '2', size: 8, merge: true, budgetEndsAt: null } }],
    ['lineage', { lineage: { kind: 'fork', runId: 'a' } }],
    ['usage', { usage: { inputTokens: 'many', outputTokens: 1 } }],
    ['resume', { resume: { count: 'twice', gapMs: 1 } }],
    ['origin', { origin: 'cron' }],
    ['issueUrl', { issueUrl: 42 }],
    ['resolvedAt', { resolvedAt: 1 }],
    ['resolvedReason', { resolvedReason: false }],
    ['resumesAt', { resumesAt: 18 }],
    ['phase', { phase: 'napping' }],
    ['phaseSince', { phaseSince: 1 }],
    ['phaseDetail', { phaseDetail: 2 }],
    ['lastActivityAt', { lastActivityAt: 3 }],
    ['activity', { activity: [] }],
    ['waitingFor', { waitingFor: { reason: 'lunch', limit: 2 } }],
    ['reviewModel', { reviewModel: 7 }],
    ['agent', { agent: 'gemini' }],
    ['proposal', { proposal: [] }],
    ['diff', { diff: { files: [], added: '1', removed: 0, compareUrl: null } }],
  ])('drops a malformed %s, keeping the record', (field, value) => {
    expect(parseRunRecord({ ...record, ...value })).toEqual({ ...record, [field]: null });
  });
});
