import { shellWorkerUrl } from '@/sw/shell-cache';

interface WorkerNavigator {
  readonly serviceWorker?: {
    readonly register: (url: string, options: { readonly scope: string }) => Promise<unknown>;
  };
}

// Browsers offer no service worker off localhost without HTTPS. The dashboard works the same without it.
export const registerShellWorker = ({
  navigator,
  workerUrl,
  build,
}: {
  readonly navigator: WorkerNavigator;
  readonly workerUrl: string;
  readonly build: string;
}): void => {
  navigator.serviceWorker
    ?.register(shellWorkerUrl({ workerUrl, build }), { scope: '/' })
    .catch(() => undefined);
};
