import { useState } from 'react';

const PARAM = 'project';

const readParam = (): string | null => new URLSearchParams(window.location.search).get(PARAM);

const writeParam = (project: string | null) => {
  const url = new URL(window.location.href);
  if (project === null) {
    url.searchParams.delete(PARAM);
  } else {
    url.searchParams.set(PARAM, project);
  }
  window.history.replaceState(window.history.state, '', url);
};

// The chosen project lives in `?project=`, so a reload or a saved link keeps it.
export const useProjectParam = () => {
  const [project, setProject] = useState<string | null>(readParam);
  const changeProject = (next: string | null) => {
    writeParam(next);
    setProject(next);
  };
  return [project, changeProject] as const;
};
