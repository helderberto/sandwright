const OUTLINE = 'M62 18 H34 Q18 18 18 34 V66 Q18 82 34 82 H66 Q82 82 82 66 V40';

interface MarkProps {
  readonly size: number;
  readonly motion?: 'intro' | 'loading';
}

export function Mark({ size, motion }: MarkProps) {
  return (
    <svg
      className={motion === undefined ? 'mark' : `mark mark--${motion}`}
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <path className="mark__wall" pathLength="1" d={OUTLINE} />
      <circle className="mark__dot" cx="50" cy="50" r="9" />
    </svg>
  );
}
