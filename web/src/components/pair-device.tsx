import { useId, useState, type FormEvent } from 'react';

import { Input } from '@/components/ui/input';
import {
  defaultDeviceName,
  pairCodeFromUrl,
  pairThisDevice,
  typedCode,
  type PairResult,
} from '@/lib/devices';

import { ActionButton } from './action-button';
import { Icon } from './icon';

const PROBLEMS: Readonly<Record<Exclude<PairResult, 'paired'>, string>> = {
  wrong: 'That code is wrong. Check it and try again.',
  closed: 'No pairing window is open. Open a new one on the machine, and use its new code.',
  offline: 'Can’t reach the dashboard. Check this device is on the same network.',
};

interface PairDeviceProps {
  readonly onPaired: () => void;
}

// What another device sees with no session: the one way in is a code from the machine.
export const PairDevice = ({ onPaired }: PairDeviceProps) => {
  const [code, setCode] = useState(() => pairCodeFromUrl(window.location.search));
  const [name, setName] = useState(() => defaultDeviceName(navigator.userAgent));
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const problemId = useId();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const result = await pairThisDevice({ code: code.replace(/\D/g, ''), name });
    setBusy(false);
    if (result === 'paired') {
      onPaired();
      return;
    }
    setProblem(PROBLEMS[result]);
  };

  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-4 py-10">
      <Icon name="phone" size={32} className="text-muted-foreground" />
      <h1 className="text-xl font-semibold tracking-tight">Pair this device</h1>
      <p className="text-sm text-pretty text-muted-foreground">
        On the machine running sandwright, run{' '}
        <code className="font-mono text-[0.8125rem]">sandwright dashboard pair</code>, or open
        Settings and choose <strong>Pair a phone</strong>. Then type the code it shows.
      </p>
      <form className="flex flex-col gap-4" onSubmit={(event) => void submit(event)}>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Pairing code
          <Input
            value={code}
            onChange={(event) => {
              setCode(typedCode(event.target.value));
            }}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="6 digits"
            required
            aria-describedby={problem === null ? undefined : problemId}
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Device name
          <Input
            value={name}
            onChange={(event) => {
              setName(event.target.value);
            }}
            maxLength={60}
          />
        </label>
        {problem === null ? null : (
          <p id={problemId} role="alert" className="text-sm text-status-failed">
            {problem}
          </p>
        )}
        <ActionButton type="submit" className="w-fit" pending={busy} pendingLabel="Pairing…">
          Pair
        </ActionButton>
      </form>
    </main>
  );
};
