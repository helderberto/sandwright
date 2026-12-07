// A timer left pending means a waiter outlived its test, and may still write to its folder.
export const checkNoTimersLeft = () => {
  if (!vi.isFakeTimers()) {
    return;
  }
  const count = vi.getTimerCount();
  if (count > 0) {
    throw new Error(
      `The test left ${count} timer${count === 1 ? '' : 's'} running. Stop or await every waiter it starts.`,
    );
  }
};
