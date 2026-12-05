import type { ActionResult } from '#/actions';

// Prints what an action did, or why it refused, and returns the exit code.
export const reportAction = (result: ActionResult<object>) => {
  if (!result.ok) {
    console.error(result.reason);
    return 1;
  }
  console.log(result.message);
  return 0;
};
