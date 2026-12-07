import { LEDGER_MAX_AGE_MS, LEDGER_MAX_BYTES, MAX_LEDGERS } from './constants';
import type { LedgerStamp } from './types';

/** Other ledgers untouched for too long, then the oldest past the count or byte budget. */
export function staleLedgerKeys(
  current: LedgerStamp,
  others: readonly LedgerStamp[],
  maxLedgers: number = MAX_LEDGERS,
  maxBytes: number = LEDGER_MAX_BYTES,
): string[] {
  const rest = others.filter((stamp) => stamp.key !== current.key);
  const isOld = (stamp: LedgerStamp) => current.updatedAt - stamp.updatedAt > LEDGER_MAX_AGE_MS;
  const fresh = rest.filter((stamp) => !isOld(stamp)).toSorted((a, b) => b.updatedAt - a.updatedAt);
  let bytes = current.bytes;

  // Newest first: a ledger stays while it fits after every newer one.
  const kept = fresh.filter((stamp, index) => {
    bytes += stamp.bytes;

    return index + 1 < maxLedgers && bytes <= maxBytes;
  });

  return rest.filter((stamp) => !kept.includes(stamp)).map((stamp) => stamp.key);
}
