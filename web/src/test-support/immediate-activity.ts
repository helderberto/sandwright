import type { Activity } from '@/lib/activity';
import type { ToastInput } from '@/lib/run-actions';

// An activity with no loading toast: the outcome shows as soon as the task answers.
export const immediateActivity = (show: (toasts: readonly ToastInput[]) => void): Activity => ({
  run: async ({ task, toasts }) => {
    const result = await task();
    show(toasts(result));
    return result;
  },
});
