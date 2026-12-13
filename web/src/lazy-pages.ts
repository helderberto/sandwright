import { lazy, type ComponentType } from 'react';

import { loadRunsPage } from '@/load-runs-page';

const lazyNamed = <Props, Name extends string>(
  load: () => Promise<Readonly<Record<Name, ComponentType<Props>>>>,
  name: Name,
) => lazy(async () => load().then((module) => ({ default: module[name] })));

// Each page loads in its own chunk: a phone never loads the desktop page, nor Settings until opened.
export const LazyHeader = lazyNamed(async () => import('@/components/header'), 'Header');

export const LazyPhoneHeader = lazyNamed(
  async () => import('@/components/phone-header'),
  'PhoneHeader',
);

export const LazyRunsPage = lazyNamed(loadRunsPage, 'RunsPage');

export const LazyPhonePage = lazyNamed(async () => import('@/phone-page'), 'PhonePage');

export const LazySettingsView = lazyNamed(
  async () => import('@/components/settings-view'),
  'SettingsView',
);

export const LazyReportPage = lazyNamed(
  async () => import('@/components/report-page'),
  'ReportPage',
);

export const LazyPairDevice = lazyNamed(
  async () => import('@/components/pair-device'),
  'PairDevice',
);

export const LazyRunPage = lazyNamed(async () => import('@/components/run-page'), 'RunPage');

export const LazyProjectsScreen = lazyNamed(
  async () => import('@/projects-screen'),
  'ProjectsScreen',
);
