import { CommandPalette } from './command-palette';
import { KeyHints } from './key-hints';
import { ShortcutsDialog } from './shortcuts-dialog';

interface KeyboardLayerProps {
  readonly message: string | null;
  readonly palette: Parameters<typeof CommandPalette>[0];
  readonly helpOpen: boolean;
  readonly onHelpChange: (open: boolean) => void;
}

// What the keyboard opens: the key hints, the shortcuts list and the command palette.
export const KeyboardLayer = ({ message, palette, helpOpen, onHelpChange }: KeyboardLayerProps) => (
  <>
    <KeyHints
      message={message}
      onHelp={() => {
        onHelpChange(true);
      }}
    />
    <ShortcutsDialog open={helpOpen} onOpenChange={onHelpChange} />
    <CommandPalette {...palette} />
  </>
);
