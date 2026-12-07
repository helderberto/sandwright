import type { AreaHolder, HeldArea } from './wait-types.ts';

// The first of an issue's areas that a running issue already holds.
export const heldArea = ({
  areas,
  holders,
}: {
  areas: readonly string[];
  holders: readonly AreaHolder[];
}): HeldArea | null =>
  areas
    .flatMap((area) =>
      holders
        .filter((holder) => holder.areas.includes(area))
        .map(({ number }) => ({
          area,
          holder: number,
        })),
    )
    .at(0) ?? null;
