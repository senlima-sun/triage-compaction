import type { SessionMessage } from 'claude-code';

import { fingerprint } from './fingerprint';
import type { Ledger } from './types';

/**
 * Drops the labels of messages a compaction removed: they never come back, and without this a
 * long session's ledger grows past the store limit. Episodes stay for their ids and fold lines.
 */
export function prunedLedger(ledger: Ledger, messages: readonly SessionMessage[]): Ledger {
  const present = new Set(messages.map(fingerprint));
  const keep = <T>(record: Record<string, T>) =>
    Object.fromEntries(Object.entries(record).filter(([print]) => present.has(print)));

  return {
    ...ledger,
    labels: keep(ledger.labels),
    seenAt: keep(ledger.seenAt),
    triaged: ledger.triaged.filter((print) => present.has(print)),
  };
}
