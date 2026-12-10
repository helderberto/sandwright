import { TooltipProvider } from '@/components/ui/tooltip';
import { makeRun } from '#/test-support';
import { render, screen } from '@/test-support/render';

import { RunList } from './run-list';

const now = Date.parse('2026-01-10T10:15:00.000Z');

const listOf = (runs: ReturnType<typeof makeRun>[]) => (
  <TooltipProvider>
    <RunList
      batches={[{ batchId: 'batch-1', queuedAt: '2026-01-10T10:00:00.000Z', runs }]}
      now={now}
      cursorId={null}
      onOpen={() => {}}
    />
  </TooltipProvider>
);

describe('RunList', () => {
  it('shows in the batch header that sandwright resumed the batch', () => {
    render(listOf([makeRun({ resume: { count: 1, gapMs: 60_000 } })]));

    expect(screen.getByRole('region', { name: 'Batch batch-1' }).textContent).toContain(
      'resumed after restart',
    );
  });

  it('says nothing of a restart for a batch that ran straight through', () => {
    render(listOf([makeRun()]));

    expect(screen.getByRole('region', { name: 'Batch batch-1' }).textContent).not.toContain(
      'resumed',
    );
  });

  it('hides the Agent column while every run shares an agent and a model', () => {
    render(listOf([makeRun({ id: 'a' }), makeRun({ id: 'b' })]));

    expect(screen.queryByText('Agent')).toBeNull();
  });

  it('shows the Agent column when models differ', () => {
    render(listOf([makeRun({ id: 'a' }), makeRun({ id: 'b', model: 'claude-sonnet-5-5' })]));

    expect(screen.getByText('Agent')).toBeDefined();
  });

  it('shows the Agent column when agents differ on the same model', () => {
    render(listOf([makeRun({ id: 'a' }), makeRun({ id: 'b', agent: 'codex' })]));

    expect(screen.getByText('Agent')).toBeDefined();
  });

  it('starts a batch that finished over a day ago collapsed, keeping its outcome', () => {
    render(listOf([makeRun({ status: 'done', finishedAt: '2026-01-09T09:00:00.000Z' })]));

    expect(screen.getByRole('button', { name: 'Expand batch batch-1' })).toBeDefined();
    expect(screen.getByText('1 done')).toBeDefined();
    expect(screen.queryByRole('listitem')).toBeNull();
  });

  it('keeps a batch that finished today open', () => {
    render(listOf([makeRun()]));

    expect(screen.getByRole('button', { name: 'Collapse batch batch-1' })).toBeDefined();
  });

  it('collapses and expands a batch from its chevron', async () => {
    const { user } = render(listOf([makeRun()]));

    await user.click(screen.getByRole('button', { name: 'Collapse batch batch-1' }));
    expect(screen.queryByRole('listitem')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Expand batch batch-1' }));
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0);
  });

  it('shows the batch start as a friendly time, with the raw id in its title', () => {
    render(listOf([makeRun()]));

    const start = screen.getByTitle('batch-1');
    expect(start).toHaveTextContent(/\d{2}:\d{2}$/);
    expect(screen.queryByText('batch-1')).toBeNull();
  });

  it('says in the batch header how many runs wait to land', () => {
    const issue = { number: 25, title: 'Sort' };
    render(
      listOf([
        makeRun({ id: 'a', issue }),
        makeRun({ id: 'b', issue }),
        makeRun({ id: 'c', status: 'running' }),
      ]),
    );

    expect(screen.getByRole('region', { name: 'Batch batch-1' }).textContent).toContain(
      '2 wait to land',
    );
    expect(screen.getAllByText('Lands when the batch ends')).toHaveLength(2);
  });

  it('puts needs-attention runs in a section above the batches', () => {
    render(
      <TooltipProvider>
        <RunList
          attention={[makeRun({ id: 'x', name: 'broken-run', status: 'failed' })]}
          batches={[
            {
              batchId: 'batch-1',
              queuedAt: '2026-01-10T10:00:00.000Z',
              runs: [makeRun({ id: 'y', name: 'fine-run' })],
            },
          ]}
          now={now}
          cursorId={null}
          onOpen={() => {}}
        />
      </TooltipProvider>,
    );

    const section = screen.getByRole('region', { name: 'Needs attention' });

    expect(screen.getByRole('heading', { name: 'Needs attention1' })).toBeInTheDocument();
    expect(section.textContent).toContain('broken-run');
    expect(section.textContent).not.toContain('fine-run');
    expect(
      section.compareDocumentPosition(screen.getByRole('region', { name: 'Batch batch-1' })),
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });
});
