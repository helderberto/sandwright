export type RunState = 'done' | 'running' | 'failed' | 'queued';

export interface Run {
  readonly title: string;
  readonly branch: string;
  readonly state: RunState;
  readonly status: string;
  readonly time: string;
  readonly note?: string;
}

export const RUNS: readonly Run[] = [
  {
    title: '#208 Keep search filters in the URL',
    branch: 'sandwright/208-search-filters-20261207-1400',
    state: 'done',
    status: 'Done',
    time: '19m 00s',
  },
  {
    title: '#210 Product images miss alt text',
    branch: 'sandwright/210-image-alt-20261207-1400',
    state: 'failed',
    status: 'Failed',
    time: '31m 00s',
    note: 'Agent idle for 1800 seconds',
  },
  {
    title: '#212 Cart totals round per line, not per order',
    branch: 'sandwright/212-cart-totals-20261207-1400',
    state: 'running',
    status: 'Running',
    time: '58m 00s',
    note: 'Checking · npm test, 2 of 3',
  },
  {
    title: '#214 Expired coupons still apply at checkout',
    branch: 'sandwright/214-coupon-expiry-20261207-1400',
    state: 'running',
    status: 'Running',
    time: '41m 00s',
    note: 'Working · pass 1 of 10',
  },
  {
    title: '#215 Gift card balance on the account page',
    branch: 'sandwright/215-gift-cards-20261207-1400',
    state: 'queued',
    status: 'Queued',
    time: '',
    note: 'waiting for a slot (2 of 2 running in this batch)',
  },
];
