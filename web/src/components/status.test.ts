import { PILLS } from './project-pill';
import { STATUS_STYLES } from './status';

describe('Clay discipline', () => {
  it('sets running text in foreground, keeping Clay for the dot', () => {
    expect(STATUS_STYLES.running.text).toBe('text-foreground');
    expect(STATUS_STYLES.running.tint).not.toContain('status-running');
    expect(STATUS_STYLES.running.dot).toContain('status-running-dot');
  });

  it('sets the running pill in foreground', () => {
    expect(PILLS.running.className).not.toContain('status-running');
  });

  it('colours the Needs you pill with the failed tokens', () => {
    expect(PILLS.attention.className).toContain('status-failed');
  });

  it('shows a run the budget never started in the queued colours, with its own label', () => {
    expect(STATUS_STYLES['not-started']).toMatchObject({
      label: 'Not started',
      text: 'text-status-queued',
    });
  });
});

describe('never colour alone', () => {
  const styles = Object.values(STATUS_STYLES);

  it('gives every status its own label', () => {
    expect(new Set(styles.map((style) => style.label)).size).toBe(styles.length);
  });

  it('gives every status a mark, each its own, the running one being the pulsing dot', () => {
    const icons = styles.flatMap((style) => (style.icon === null ? [] : [style.icon]));
    expect(styles.length - icons.length).toBe(1);
    expect(STATUS_STYLES.running.icon).toBeNull();
    expect(new Set(icons).size).toBe(icons.length);
  });
});
