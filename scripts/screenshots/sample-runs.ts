import { PASS_REASON, type RunPass, type RunRecord } from '#/shared';
import { at, recordOf, type Sample } from './record-of.ts';

const STOREFRONT = {
  repo: '/work/acme/storefront',
  batchId: '20261207-1400',
  batchSize: 5,
  merge: true,
};
const BILLING = {
  repo: '/work/acme/billing-api',
  batchId: '20261207-1300',
  batchSize: 4,
  merge: false,
};
const IDLE_ERROR = 'Agent idle for 1800 seconds';

type Issue = Omit<Sample, keyof typeof STOREFRONT>;

const pass = (number: number, minutesAgo: number): RunPass => ({
  number,
  reason: number === 1 ? PASS_REASON.first : PASS_REASON.checkFailed,
  prompt: number === 1 ? 'Work on the issue.' : 'npm test failed. Fix it.',
  startedAt: at(minutesAgo),
  endedAt: null,
  ended: null,
  contextSize: null,
});

const finished = ({ started, took }: { started: number; took: number }) => ({
  startedAt: at(started),
  finishedAt: at(started - took),
  usage: { inputTokens: 184_000, outputTokens: 21_500 },
});

const STOREFRONT_RUNS: readonly Issue[] = [
  {
    issue: 212,
    slug: 'cart-totals',
    title: 'Cart totals round per line, not per order',
    position: 1,
    run: {
      status: 'running',
      startedAt: at(58),
      commits: 2,
      currentPass: 2,
      passes: [{ ...pass(1, 58), endedAt: at(30) }, pass(2, 30)],
      phase: 'checking',
      phaseSince: at(2),
      phaseDetail: 'npm test, 2 of 3',
      timeline: [
        { phase: 'setup', since: at(58) },
        { phase: 'working', since: at(57) },
        { phase: 'checking', since: at(32) },
        { phase: 'working', since: at(30) },
        { phase: 'checking', since: at(2) },
      ],
      lastActivityAt: at(2),
      activity: 'Running npm test',
    },
  },
  {
    issue: 214,
    slug: 'coupon-expiry',
    title: 'Expired coupons still apply at checkout',
    position: 2,
    run: {
      status: 'running',
      startedAt: at(41),
      currentPass: 1,
      passes: [pass(1, 40)],
      phase: 'working',
      phaseSince: at(40),
      timeline: [
        { phase: 'setup', since: at(41) },
        { phase: 'working', since: at(40) },
      ],
      lastActivityAt: at(1),
      activity: 'Editing src/checkout/coupon.ts',
    },
  },
  {
    issue: 208,
    slug: 'search-filters',
    title: 'Keep search filters in the URL',
    position: 3,
    run: {
      ...finished({ started: 59, took: 19 }),
      status: 'done',
      commits: 3,
      prUrl: 'https://github.com/acme/storefront/pull/219',
    },
  },
  {
    issue: 210,
    slug: 'image-alt',
    title: 'Product images miss alt text',
    position: 4,
    run: { ...finished({ started: 57, took: 31 }), status: 'failed', error: IDLE_ERROR },
  },
  {
    issue: 215,
    slug: 'gift-cards',
    title: 'Gift card balance on the account page',
    position: 5,
    run: { status: 'queued', waitingFor: { reason: 'parallel', limit: 2 } },
  },
];

const BILLING_RUNS: readonly Issue[] = [
  {
    issue: 36,
    slug: 'invoice-pdf',
    title: 'Invoice PDF shows the wrong VAT number',
    position: 1,
    run: {
      ...finished({ started: 118, took: 27 }),
      status: 'done',
      commits: 2,
      prUrl: 'https://github.com/acme/billing-api/pull/44',
    },
  },
  {
    issue: 38,
    slug: 'retry-webhooks',
    title: 'Retry failed payment webhooks',
    position: 2,
    run: { ...finished({ started: 117, took: 33 }), status: 'failed', error: IDLE_ERROR },
  },
  {
    issue: 41,
    slug: 'proration',
    title: 'Prorate plan changes mid-cycle',
    position: 3,
    run: {
      status: 'paused',
      startedAt: at(90),
      commits: 1,
      currentPass: 1,
      passes: [pass(1, 89)],
      resumesAt: at(-180),
    },
  },
  {
    issue: 39,
    slug: 'currency-format',
    title: 'Format amounts in the customer locale',
    position: 4,
    run: { ...finished({ started: 84, took: 60 }), status: 'stopped', error: 'Budget exceeded' },
  },
];

// Made-up runs in two made-up repos, covering each status the dashboard shows.
export const sampleRuns = (logsDir: string): readonly RunRecord[] => [
  ...STOREFRONT_RUNS.map((issue) => recordOf({ logsDir, sample: { ...STOREFRONT, ...issue } })),
  ...BILLING_RUNS.map((issue) =>
    recordOf({
      logsDir,
      sample: { ...BILLING, ...issue, run: { queuedAt: at(120), ...issue.run } },
    }),
  ),
];
