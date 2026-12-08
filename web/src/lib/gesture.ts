// How far a finger moves before a drag counts as a swipe or a pull.
export const SWIPE_PX = 80;

export const PULL_PX = 70;

export interface Delta {
  readonly dx: number;
  readonly dy: number;
}

// A mostly sideways drag far enough is a swipe. A scroll, mostly up or down, is not.
export const swipeOf = ({ dx, dy }: Delta): 'left' | 'right' | null => {
  if (Math.abs(dx) < SWIPE_PX || Math.abs(dy) >= Math.abs(dx)) {
    return null;
  }
  return dx > 0 ? 'right' : 'left';
};

// A mostly downward drag far enough, from the top of the page, refreshes it.
export const isPull = ({ delta, atTop }: { readonly delta: Delta; readonly atTop: boolean }) =>
  atTop && delta.dy >= PULL_PX && delta.dy > Math.abs(delta.dx);
