interface Costed {
  readonly passes: readonly { readonly costUsd?: number }[];
}

const sum = (costs: readonly (number | null | undefined)[]) => {
  const known = costs.filter((cost) => typeof cost === 'number');
  return known.length === 0 ? null : known.reduce((total, cost) => total + cost, 0);
};

// A run's estimated cost in US dollars at list price. Null when no pass reported one.
export const runCost = ({ passes }: Costed) => sum(passes.map((pass) => pass.costUsd));

export const totalCost = (runs: readonly Costed[]) => sum(runs.map(runCost));

export const formatCost = (usd: number) => (usd < 0.005 ? '<$0.01' : `$${usd.toFixed(2)}`);

export const COST_LABEL = 'estimated, at list price';
