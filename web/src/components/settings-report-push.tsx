import { useReportPush } from '@/hooks/use-report-push';

import { SwitchField } from './settings-controls';

const HINTS = {
  denied: 'The browser blocked notifications for this site. Allow them in its settings.',
  failed: 'Could not turn it on. Pair this device first, and open the dashboard over HTTPS.',
} as const;

// Shown only where the browser can take a push: it needs HTTPS or localhost, and a service worker.
export const SettingsReportPush = () => {
  const { supported, state, setOn } = useReportPush();
  if (!supported) {
    return null;
  }
  const hint = state === 'denied' || state === 'failed' ? HINTS[state] : null;
  return (
    <>
      <SwitchField
        label="Morning report on this device"
        checked={state === 'on'}
        disabled={state === 'working'}
        onChange={setOn}
      />
      {hint === null ? null : <p className="text-xs text-pretty text-muted-foreground">{hint}</p>}
    </>
  );
};
