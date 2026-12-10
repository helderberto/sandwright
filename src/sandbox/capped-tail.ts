// Output kept as its last `cap` characters, so a chatty command can't fill memory.
export const appendTail = ({
  tail,
  chunk,
  cap,
}: {
  tail: string;
  chunk: string;
  cap: number;
}): string => `${tail}${chunk}`.slice(-cap);
