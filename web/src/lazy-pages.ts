import { lazy } from 'react';

import { loadRunsPage } from '@/load-runs-page';

// Each page loads in its own chunk: a phone never loads the desktop page, nor Settings until opened.
export const LazyHeader = lazy(async () =>
  import('@/components/header').then(({ Header }) => ({ default: Header })),
);

export const LazyPhoneHeader = lazy(async () =>
  import('@/components/phone-header').then(({ PhoneHeader }) => ({ default: PhoneHeader })),
);

export const LazyRunsPage = lazy(async () =>
  loadRunsPage().then(({ RunsPage }) => ({ default: RunsPage })),
);

export const LazyPhonePage = lazy(async () =>
  import('@/phone-page').then(({ PhonePage }) => ({ default: PhonePage })),
);

export const LazySettingsView = lazy(async () =>
  import('@/components/settings-view').then(({ SettingsView }) => ({ default: SettingsView })),
);

export const LazyReportPage = lazy(async () =>
  import('@/components/report-page').then(({ ReportPage }) => ({ default: ReportPage })),
);

export const LazyPairDevice = lazy(async () =>
  import('@/components/pair-device').then(({ PairDevice }) => ({ default: PairDevice })),
);

export const LazyRunPage = lazy(async () =>
  import('@/components/run-page').then(({ RunPage }) => ({ default: RunPage })),
);

export const LazyInsightsPage = lazy(async () =>
  import('@/components/insights-page').then(({ InsightsPage }) => ({ default: InsightsPage })),
);
