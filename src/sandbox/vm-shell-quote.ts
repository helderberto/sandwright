// One word for a POSIX shell, whatever it holds.
export const quote = (value: string): string => `'${value.replaceAll("'", `'\\''`)}'`;
