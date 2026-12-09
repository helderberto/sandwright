import { describeDefaults } from './run-defaults';

describe('describeDefaults', () => {
  it('names each default set, in a fixed order, with its value', () => {
    expect(
      describeDefaults({
        reviewModel: null,
        merge: true,
        budgetMs: 7_200_000,
        parallel: 3,
        maxIterations: 10,
        model: 'claude-opus-5-5',
        review: false,
        sandbox: 'sandwright',
      }),
    ).toEqual([
      { label: 'Parallel', value: '3' },
      { label: 'Budget', value: '2h 00m' },
      { label: 'Iterations', value: '10' },
      { label: 'Model', value: 'claude-opus-5-5' },
      { label: 'Merge', value: 'yes' },
      { label: 'Review', value: 'no' },
      { label: 'Reviewer model', value: 'the run’s own' },
      { label: 'Sandbox', value: 'sandwright' },
    ]);
  });

  it('leaves out what is not set', () => {
    expect(describeDefaults({ budgetMs: null })).toEqual([{ label: 'Budget', value: 'none' }]);
    expect(describeDefaults({})).toEqual([]);
  });
});
