import { ICON_SHAPES } from './icon-shapes';

export type IconName = keyof typeof ICON_SHAPES;

// Object.keys widens to string; the keys are the shapes' own names.
export const ICON_NAMES = Object.keys(ICON_SHAPES) as readonly IconName[];

// 1.75 at 16px and below keeps a hairline wall legible; 1.5 from 24px.
export const strokeFor = (size: number): number => {
  if (size <= 16) {
    return 1.75;
  }
  return size <= 20 ? 1.6 : 1.5;
};

export interface IconProps {
  readonly name: IconName;
  readonly size?: number;
  readonly label?: string;
  readonly strokeWidth?: number;
  readonly className?: string;
}

// sandwright's own icons: a 24px grid, currentColor, and the accent only on the live part.
export const Icon = ({ name, size = 16, label, strokeWidth, className }: IconProps) => (
  <svg
    className={className === undefined ? 'icon' : `icon ${className}`}
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={strokeWidth ?? strokeFor(size)}
    strokeLinecap="round"
    strokeLinejoin="round"
    role={label === undefined ? undefined : 'img'}
    aria-label={label}
    aria-hidden={label === undefined ? true : undefined}
  >
    {ICON_SHAPES[name]}
  </svg>
);

export interface MarkProps {
  readonly className?: string;
  readonly strokeWidth?: number;
}

// An icon as a component with a Lucide-like props shape, for tables that hold components.
export const markOf =
  (name: IconName) =>
  ({ className, strokeWidth }: MarkProps) => (
    <Icon name={name} className={className} strokeWidth={strokeWidth} />
  );
