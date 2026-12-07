import type { Ledger } from './types';

export const emptyLedger = (): Ledger => ({
  labels: {},
  seenAt: {},
  episodes: {},
  triaged: [],
  updatedAt: 0,
});
