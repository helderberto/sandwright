import { lazy, Suspense, useState } from 'react';

import { isThisMachine } from '@/lib/this-machine';

const LazyAddProjectDialog = lazy(() =>
  import('@/components/add-project-dialog').then((module) => ({
    default: module.AddProjectDialog,
  })),
);

// Opens the add dialog from any button. Only this machine adds: other devices can't write.
export const useAddProject = (token: string | null) => {
  const [open, setOpen] = useState<boolean | null>(null);
  const writer = isThisMachine() ? token : null;
  const dialog =
    writer === null || open === null ? null : (
      <Suspense fallback={null}>
        <LazyAddProjectDialog open={open} onOpenChange={setOpen} token={writer} />
      </Suspense>
    );
  return {
    canAdd: writer !== null,
    start: () => {
      setOpen(true);
    },
    dialog,
  };
};
