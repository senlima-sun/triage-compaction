import type { TriageTally } from './types';

export const addTally = (a: TriageTally, b: TriageTally): TriageTally => ({
  noise: a.noise + b.noise,
  keep: a.keep + b.keep,
  episode: a.episode + b.episode,
  resolved: a.resolved + b.resolved,
});
