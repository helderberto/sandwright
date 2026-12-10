import { act, renderHook } from '@testing-library/react';

import { OPEN_PALETTE_EVENT, useCommandPalette } from './use-command-palette';

const press = (init: KeyboardEventInit) => {
  const event = new KeyboardEvent('keydown', {
    key: 'k',
    bubbles: true,
    cancelable: true,
    ...init,
  });
  act(() => {
    document.body.dispatchEvent(event);
  });
  return event;
};

describe('useCommandPalette', () => {
  it('toggles on Cmd K and Ctrl K', () => {
    const { result } = renderHook(() => useCommandPalette());
    const first = press({ metaKey: true });
    expect(result.current[0]).toBe(true);
    expect(first.defaultPrevented).toBe(true);
    press({ ctrlKey: true });
    expect(result.current[0]).toBe(false);
  });

  it('opens even while typing in a field', () => {
    const { result } = renderHook(() => useCommandPalette());
    const input = document.createElement('input');
    document.body.append(input);
    onTestFinished(() => {
      input.remove();
    });
    act(() => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    });
    expect(result.current[0]).toBe(true);
  });

  it('ignores a bare K', () => {
    const { result } = renderHook(() => useCommandPalette());
    press({});
    expect(result.current[0]).toBe(false);
  });

  it('opens from the header hint', () => {
    const { result } = renderHook(() => useCommandPalette());
    act(() => {
      window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
    });
    expect(result.current[0]).toBe(true);
  });
});
