// Narrow, or a finger for a pointer: the layout for one thumb.
export const PHONE_QUERY = '(max-width: 639px), (pointer: coarse)';

// Every tap target in the phone layout is at least 44px each way: 2.75rem.
export const TAP = 'min-h-11 min-w-11';

export type PhoneTab = 'attention' | 'running' | 'all';

export const PHONE_TABS: readonly { readonly tab: PhoneTab; readonly label: string }[] = [
  { tab: 'attention', label: 'Needs you' },
  { tab: 'running', label: 'Running' },
  { tab: 'all', label: 'All' },
];
