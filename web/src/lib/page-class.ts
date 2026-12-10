import type { Connection } from '@/hooks/use-runs';

import { cn } from './utils';

interface Loaded {
  readonly runs: readonly unknown[] | null;
  readonly connection: Connection;
}

const REFUSED: readonly Connection[] = ['offline', 'unauthorized'];

// Blocked: there are no runs and none are coming. Loading: none yet, but on their way.
export const pageState = ({ runs, connection }: Loaded) => {
  const blocked = runs === null && REFUSED.includes(connection);
  return { blocked, loading: runs === null && !blocked };
};

// Until the first runs arrive the page holds its place unseen, so the notices that
// come with them cannot push what the reader already sees.
export const pageClass = (loading: boolean): string =>
  cn(
    'mx-auto flex max-w-[120rem] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 md:pb-16',
    loading && 'invisible',
  );
