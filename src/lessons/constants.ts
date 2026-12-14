export const LESSON_TAG = 'lesson';

export const EXCERPT_LIMIT = 3000;

export const lessonBranch = ({ runId, kind }: { runId: string; kind: string }) =>
  `lessons/${runId}-${kind}`;
