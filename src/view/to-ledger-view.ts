import type { LedgerView } from '../../types/index.d';
import { isCondensed, type Ledger } from '../triage/index';

export function toLedgerView(ledger: Ledger): LedgerView {
  const counts = { keep: 0, noise: 0, episode: 0 };

  for (const label of Object.values(ledger.labels)) {
    if (label === 'keep' || label === 'noise') counts[label] += 1;
    else if (isCondensed(label)) counts.keep += 1;
    else counts.episode += 1;
  }

  const episodes = Object.entries(ledger.episodes).map(([id, episode]) => ({ id, ...episode }));

  return { ...counts, episodes, updatedAt: ledger.updatedAt };
}
