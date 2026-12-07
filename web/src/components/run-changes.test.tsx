import { makeRun } from '@/test-support/make-run';
import { render, screen, within } from '@/test-support/render';

import { RunChanges } from './run-changes';

const COMPARE = 'https://github.com/me/app/compare/main...sandwright/dark-mode';
const PR = 'https://github.com/me/app/pull/12';

const filesOf = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    path: `src/file-${i + 1}.ts`,
    added: i + 1,
    removed: 1,
  }));

const diffOf = (count: number, compareUrl: string | null = null) => {
  const files = filesOf(count);
  return {
    files,
    added: files.reduce((sum, file) => sum + file.added, 0),
    removed: count,
    compareUrl,
  };
};

const items = () =>
  within(screen.getByRole('list', { name: 'Files changed' })).getAllByRole('listitem');

describe('RunChanges', () => {
  describe('Rendering', () => {
    it('lists each file with its counts, and the total', () => {
      render(<RunChanges run={makeRun({ diff: diffOf(2) })} />);

      expect(items().map((item) => item.textContent)).toEqual([
        'src/file-1.ts+1−1',
        'src/file-2.ts+2−1',
      ]);
      expect(screen.getByText('2 files changed, +3 −2')).toBeInTheDocument();
    });

    it("links the pull request's files when there is one", () => {
      render(<RunChanges run={makeRun({ prUrl: PR, diff: diffOf(1, COMPARE) })} />);

      expect(screen.getByRole('link', { name: 'Files on the pull request' })).toHaveAttribute(
        'href',
        `${PR}/files`,
      );
    });

    it('links the compare view when the branch is pushed without a pull request', () => {
      render(<RunChanges run={makeRun({ diff: diffOf(1, COMPARE) })} />);

      expect(screen.getByRole('link', { name: 'Compare on GitHub' })).toHaveAttribute(
        'href',
        COMPARE,
      );
    });

    it('renders a path that holds HTML as text, never as HTML', () => {
      const path = '<img src=x onerror=alert(1)>.ts';
      render(
        <RunChanges
          run={makeRun({
            diff: {
              files: [{ path, added: 1, removed: 0 }],
              added: 1,
              removed: 0,
              compareUrl: null,
            },
          })}
        />,
      );

      expect(screen.getByText(path)).toBeInTheDocument();
      expect(screen.queryByRole('img')).toBeNull();
    });
  });

  describe('User Interactions', () => {
    it('collapses a long list after 15 files, and expands it', async () => {
      const { user } = render(<RunChanges run={makeRun({ diff: diffOf(20) })} />);

      expect(items()).toHaveLength(15);

      await user.click(screen.getByRole('button', { name: 'Show all 20 files' }));

      expect(items()).toHaveLength(20);

      await user.click(screen.getByRole('button', { name: 'Show fewer' }));

      expect(items()).toHaveLength(15);
    });
  });

  describe('Edge Cases', () => {
    it('renders nothing before the first pass ends', () => {
      render(<RunChanges run={makeRun()} />);

      expect(screen.queryByRole('region', { name: 'Files changed' })).toBeNull();
    });

    it('says when the branch changed no files', () => {
      render(<RunChanges run={makeRun({ diff: diffOf(0) })} />);

      expect(screen.getByText('No files changed')).toBeInTheDocument();
      expect(screen.queryByRole('list', { name: 'Files changed' })).toBeNull();
    });

    it('has no link and no toggle for a short list on an unpushed branch', () => {
      render(<RunChanges run={makeRun({ diff: diffOf(15) })} />);

      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.queryByRole('button')).toBeNull();
    });
  });
});
