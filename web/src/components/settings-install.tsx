import { DownloadIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import type { InstallPrompt } from '@/hooks/use-install-prompt';
import { INSTALL_LABEL, IOS_INSTALL_HINT } from '@/lib/install';

import { SettingsGroup } from './settings-controls';

interface SettingsInstallProps {
  readonly prompt: InstallPrompt;
}

export const SettingsInstall = ({ prompt }: SettingsInstallProps) => {
  if (!prompt.canInstall && !prompt.iosHint) {
    return null;
  }
  return (
    <SettingsGroup title="Install">
      <p className="text-sm text-pretty text-muted-foreground">
        Open the dashboard as its own app, apart from your browser tabs.
      </p>
      {prompt.canInstall ? (
        <Button variant="outline" className="w-fit" onClick={prompt.install}>
          <DownloadIcon />
          {INSTALL_LABEL}
        </Button>
      ) : (
        <p className="text-sm">{IOS_INSTALL_HINT}</p>
      )}
    </SettingsGroup>
  );
};
