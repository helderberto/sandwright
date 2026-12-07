import { DownloadIcon } from 'lucide-react';

import { DropdownMenuItem, DropdownMenuSeparator } from '@/components/ui/dropdown-menu';
import type { InstallPrompt } from '@/hooks/use-install-prompt';
import { INSTALL_LABEL, IOS_INSTALL_HINT } from '@/lib/install';

export const InstallItems = ({ prompt }: { readonly prompt: InstallPrompt }) => {
  if (!prompt.canInstall && !prompt.iosHint) {
    return null;
  }
  return (
    <>
      <DropdownMenuSeparator />
      {prompt.canInstall ? (
        <DropdownMenuItem onSelect={prompt.install}>
          <DownloadIcon />
          {INSTALL_LABEL}
        </DropdownMenuItem>
      ) : (
        <p className="max-w-56 px-2 py-1.5 text-xs text-pretty text-muted-foreground">
          {IOS_INSTALL_HINT}
        </p>
      )}
    </>
  );
};
