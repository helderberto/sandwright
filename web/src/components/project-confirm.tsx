import { useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

import { ActionButton } from './action-button';

export interface ConfirmRequest {
  readonly question: string;
  readonly detail: ReactNode;
  readonly label: string;
  readonly onConfirm: () => Promise<unknown>;
}

interface ProjectConfirmProps {
  readonly request: ConfirmRequest | null;
  readonly onClose: () => void;
}

// Asks once more before a project action writes, and says what it touches.
export const ProjectConfirm = ({ request, onClose }: ProjectConfirmProps) => {
  const [pending, setPending] = useState(false);
  return (
    <Dialog
      open={request !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      {request === null ? null : (
        <DialogContent>
          <DialogTitle>{request.question}</DialogTitle>
          <DialogDescription asChild>
            <div>{request.detail}</div>
          </DialogDescription>
          <div className="flex justify-end gap-2 max-lg:flex-col-reverse max-lg:*:h-11 max-lg:*:w-full">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <ActionButton
              size="sm"
              pending={pending}
              pendingLabel="Working…"
              onClick={() => {
                setPending(true);
                void request.onConfirm().finally(() => {
                  setPending(false);
                  onClose();
                });
              }}
            >
              {request.label}
            </ActionButton>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
};
