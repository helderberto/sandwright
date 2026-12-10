export interface Hsl {
  readonly h: number;
  readonly s: number;
  readonly l: number;
}

export type Mode = 'light' | 'dark';

export interface GroveTheme {
  readonly source: string;
  readonly variant: Mode;
  readonly colours: Readonly<Record<string, string>>;
}

export interface Adjustment {
  readonly token: string;
  readonly from: string;
  readonly to: string;
  readonly why: string;
}

export interface Converted {
  readonly tokens: Readonly<Record<string, string>>;
  readonly adjustments: readonly Adjustment[];
}
