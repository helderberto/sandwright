import { initCopy } from './copy';

describe('copy buttons', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML =
      '<div class="code-block"><button data-copy aria-label="Copy code"></button><pre><code>pnpm test\n</code></pre><p data-copy-status></p></div>';
    Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
    initCopy();
  });

  it('copies the code, confirms, then resets', async () => {
    document.querySelector<HTMLButtonElement>('[data-copy]')?.click();
    await vi.advanceTimersByTimeAsync(0);
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('pnpm test');
    expect(document.querySelector('.code-block')?.hasAttribute('data-copied')).toBe(true);
    expect(document.querySelector('[data-copy-status]')?.textContent).toBe('Copied to clipboard');
    await vi.advanceTimersByTimeAsync(1800);
    expect(document.querySelector('.code-block')?.hasAttribute('data-copied')).toBe(false);
  });
});
