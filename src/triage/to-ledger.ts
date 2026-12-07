import { emptyLedger } from './empty-ledger';
import { isRecord } from './is-record';
import { toSessionState } from './to-session-state';
import type { Ledger } from './types';

export function toLedger(stored: unknown): Ledger {
  if (!isRecord(stored)) return emptyLedger();

  const { labels, seenAt, episodes, triaged, updatedAt, focusSince } = stored;
  if (!isRecord(labels) || !isRecord(episodes) || !Array.isArray(triaged)) return emptyLedger();

  return {
    ...toSessionState(stored),
    ...(typeof focusSince === 'number' && { focusSince }),
    labels: labels as Ledger['labels'],
    seenAt: isRecord(seenAt) ? (seenAt as Ledger['seenAt']) : {},
    episodes: episodes as Ledger['episodes'],
    triaged: triaged.filter((print): print is string => typeof print === 'string'),
    updatedAt: typeof updatedAt === 'number' ? updatedAt : 0,
  };
}
