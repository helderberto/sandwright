import { lazy } from 'react';

// Parts of a page opened on demand load in their own chunks, so the runs list paints first.
export const LazyReviewsPanel = lazy(async () =>
  import('./reviews-panel').then(({ ReviewsPanel }) => ({ default: ReviewsPanel })),
);

export const LazyRunBody = lazy(async () =>
  import('./run-body').then(({ RunBody }) => ({ default: RunBody })),
);
