import { checkNoTimersLeft } from './no-timers-left.ts';

afterEach(() => {
  try {
    checkNoTimersLeft();
  } finally {
    vi.useRealTimers();
  }
});
