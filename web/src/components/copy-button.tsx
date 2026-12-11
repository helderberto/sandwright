import { CheckIcon, CopyIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { useAnnounce } from './announce-context';

const CONFIRM_MS = 1500;

interface CopyButtonProps {
  readonly value: string;
  readonly label: string;
  // Shown beside the icon; without it, the button is the icon alone.
  readonly text?: string;
  readonly className?: string;
}

export const CopyButton = ({ value, label, text, className }: CopyButtonProps) => {
  const [copied, setCopied] = useState(false);
  const announce = useAnnounce();

  useEffect(() => {
    if (!copied) {
      return undefined;
    }
    const timer = window.setTimeout(() => {
      setCopied(false);
    }, CONFIRM_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [copied]);

  return (
    <Button
      type="button"
      variant={text === undefined ? 'ghost' : 'outline'}
      size={text === undefined ? 'icon-sm' : 'sm'}
      className={cn(
        text === undefined ? 'text-muted-foreground hover:text-foreground' : 'h-7 px-2.5 text-xs',
        className,
      )}
      aria-label={copied ? 'Copied' : label}
      title={copied ? 'Copied' : label}
      onClick={(event) => {
        event.stopPropagation();
        navigator.clipboard.writeText(value).then(
          () => {
            setCopied(true);
            announce('Copied');
          },
          () => undefined,
        );
      }}
    >
      {copied ? (
        <CheckIcon className="size-3.5 text-status-done" />
      ) : (
        <CopyIcon className="size-3.5" />
      )}
      {text}
    </Button>
  );
};
