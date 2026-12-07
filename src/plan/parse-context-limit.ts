import type { ContextLimit } from '#/shared';

const TOKENS = /^\d+$/;
const PERCENT = /^(\d+(?:\.\d+)?)%$/;

const tokens = (value: number): ContextLimit | null =>
  Number.isInteger(value) && value >= 1 ? { tokens: value } : null;

const fromText = (text: string): ContextLimit | null => {
  if (TOKENS.test(text)) {
    return tokens(Number(text));
  }
  const percent = Number(PERCENT.exec(text)?.[1] ?? Number.NaN);
  return percent > 0 && percent <= 100 ? { percent } : null;
};

// A token count, as a number or digits, or a share of the model's window, such as "70%".
export const parseContextLimit = ({
  label,
  value,
}: {
  label: string;
  value: unknown;
}): ContextLimit => {
  const limit = typeof value === 'number' ? tokens(value) : fromText(String(value));
  if (limit === null) {
    throw new Error(
      `${label} must be a token count, such as 200000, or a share of the window up to 100%, such as 70%`,
    );
  }
  return limit;
};
