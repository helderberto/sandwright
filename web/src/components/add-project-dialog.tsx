import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { postSetup, type SetupReply, type SetupRequest } from '@/lib/project-setup';

import { FirstTasks } from './first-tasks';
import { SetupChecklist } from './setup-checklist';

type Stage = 'ask' | 'preview' | 'done';

interface OutputProps {
  readonly text: string;
}

const Output = ({ text }: OutputProps) => (
  <pre className="max-h-64 overflow-auto rounded-md bg-muted p-3 text-xs whitespace-pre-wrap">
    {text}
  </pre>
);

interface AddProjectDialogProps {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly token: string;
}

// Adds a repo the way sandwright add does: preview, add, then its checks and first tasks.
export const AddProjectDialog = ({ open, onOpenChange, token }: AddProjectDialogProps) => {
  const [target, setTarget] = useState('');
  const [stage, setStage] = useState<Stage>('ask');
  const [reply, setReply] = useState<SetupReply | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async (request: SetupRequest, next: Stage) => {
    setBusy(true);
    const answer = await postSetup({ request, token });
    setBusy(false);
    const failed = answer === null || answer.ok === false;
    setReply(answer ?? { ok: false, output: 'The dashboard refused the request.', status: null });
    setStage(failed && next === 'preview' ? 'ask' : next);
  };

  const status = reply?.status ?? null;
  const failure = reply !== null && reply.ok === false ? (reply.output ?? '') : null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent placement="centered" className="lg:max-w-xl">
        <DialogTitle>Add a project</DialogTitle>
        <DialogDescription>
          Sets a repo up as sandwright add does: config, labels, the watch and a doctor check.
        </DialogDescription>
        {stage === 'done' && status !== null ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm">
              Added <span className="font-mono">{status.repo}</span>.
            </p>
            <SetupChecklist checks={status.checks} />
            <FirstTasks
              status={status}
              busy={busy}
              onLabel={(number) => {
                void send({ step: 'label', repo: status.repo, number }, 'done');
              }}
              onTriage={() => {
                void send({ step: 'triage', repo: status.repo }, 'done');
              }}
            />
          </div>
        ) : (
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void send(
                { step: 'add', target, dryRun: stage === 'ask' },
                stage === 'ask' ? 'preview' : 'done',
              );
            }}
          >
            <div className="flex flex-col gap-1 text-sm">
              <label htmlFor="add-project-target">Folder or GitHub URL</label>
              <Input
                id="add-project-target"
                value={target}
                disabled={stage !== 'ask' || busy}
                placeholder="~/workspace/shop or https://github.com/acme/shop"
                onChange={(event) => {
                  setTarget(event.target.value);
                }}
              />
            </div>
            {failure === null ? null : <Output text={failure} />}
            {stage === 'preview' && reply?.output !== undefined ? (
              <Output text={reply.output} />
            ) : null}
            <div className="flex justify-end gap-2 max-lg:flex-col-reverse max-lg:*:h-11">
              {stage === 'preview' ? (
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setStage('ask');
                  }}
                >
                  Back
                </Button>
              ) : null}
              <Button type="submit" disabled={busy || target.trim() === ''}>
                {busy ? 'Working…' : stage === 'ask' ? 'Preview' : 'Add project'}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
};
