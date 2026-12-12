import { insightValues } from './insight-values';

const stats = { finished: 8, merged: 4, costUsd: 10, rework: 3, firstTry: 3 };

describe('insightValues', () => {
  it('words the four numbers', () => {
    expect(insightValues(stats)).toEqual([
      { metric: 'merged', label: 'Merged', value: '50%', detail: '4 of 8 runs', rate: 0.5 },
      {
        metric: 'cost',
        label: 'Cost per merged PR',
        value: '$2.50',
        detail: '$10.00 in all, estimated, at list price',
        rate: null,
      },
      {
        metric: 'rework',
        label: 'Rework passes',
        value: '3',
        detail: 'checks or reviews sent back',
        rate: null,
      },
      {
        metric: 'first-try',
        label: 'First try',
        value: '75%',
        detail: '3 of 4 merged',
        rate: 0.75,
      },
    ]);
  });

  it('shows a dash where there is nothing to divide', () => {
    const values = insightValues({ finished: 0, merged: 0, costUsd: null, rework: 0, firstTry: 0 });

    expect(values.map(({ value, rate }) => [value, rate])).toEqual([
      ['–', null],
      ['–', null],
      ['0', null],
      ['–', null],
    ]);
  });
});
