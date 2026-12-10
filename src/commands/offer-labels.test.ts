import { offerLabels } from './offer-labels.ts';

const setup = (answer: boolean | null) => {
  const sync = vi.fn(async () => ['created  hitl']);
  const log = vi.fn();
  const confirm = answer === null ? null : vi.fn(async () => answer);
  return { sync, log, confirm };
};

describe('offerLabels', () => {
  it('creates the labels when the person says yes', async () => {
    const deps = setup(true);

    await offerLabels(deps);

    expect(deps.sync).toHaveBeenCalledOnce();
    expect(deps.log).toHaveBeenCalledWith('created  hitl');
  });

  it('leaves the labels when the person says no, and names the command', async () => {
    const deps = setup(false);

    await offerLabels(deps);

    expect(deps.sync).not.toHaveBeenCalled();
    expect(deps.log).toHaveBeenCalledWith('Run sandwright labels to create them later.');
  });

  it('only names the command without a terminal to ask on', async () => {
    const deps = setup(null);

    await offerLabels(deps);

    expect(deps.sync).not.toHaveBeenCalled();
    expect(deps.log).toHaveBeenCalledWith('Run sandwright labels to create them.');
  });

  it('reports a failed sync and the command to retry', async () => {
    const deps = { ...setup(true), sync: vi.fn().mockRejectedValue(new Error('no remote')) };

    await offerLabels(deps);

    expect(deps.log).toHaveBeenCalledWith(
      "Couldn't create the labels: no remote. Run sandwright labels to retry.",
    );
  });
});
