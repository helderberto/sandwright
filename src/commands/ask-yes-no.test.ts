import { askYesNo, makeAsk } from './ask-yes-no.ts';

describe('makeAsk', () => {
  it('says yes to every question with --yes', async () => {
    const ask = makeAsk({ yes: true, isTTY: false });

    expect(await ask?.('Go on?')).toBe(true);
  });

  it('asks on a terminal', () => {
    expect(makeAsk({ yes: false, isTTY: true })).toBe(askYesNo);
  });

  it('has nobody to ask without a terminal or --yes', () => {
    expect(makeAsk({ yes: false, isTTY: false })).toBeNull();
  });
});
