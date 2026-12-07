import { useId } from 'react';

import {
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/components/ui/dropdown-menu';
import type { PageSizeSetting } from '@/hooks/use-run-pages';
import { PAGE_SIZES, parsePageSize } from '@/lib/page-runs';

export const PageSizeItems = ({ setting }: { readonly setting: PageSizeSetting }) => {
  const labelId = useId();
  return (
    <>
      <DropdownMenuLabel id={labelId}>Runs per page</DropdownMenuLabel>
      <DropdownMenuRadioGroup
        aria-labelledby={labelId}
        value={String(setting.size)}
        onValueChange={(value) => {
          setting.setSize(parsePageSize(value));
        }}
      >
        {PAGE_SIZES.map((size) => (
          <DropdownMenuRadioItem key={size} value={String(size)}>
            {size}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  );
};
