import { BATCH_MAX_CHARS } from './constants';
import { renderEntry } from './render-entry';
import type { TriageEntry } from './types';

export function splitBatches(
  entries: readonly TriageEntry[],
  maxChars: number = BATCH_MAX_CHARS,
): TriageEntry[][] {
  const batches: TriageEntry[][] = [];
  let batch: TriageEntry[] = [];
  let size = 0;

  for (const entry of entries) {
    const length = renderEntry(entry, 0).length + 1;

    if (batch.length > 0 && size + length > maxChars) {
      batches.push(batch);
      batch = [];
      size = 0;
    }

    batch.push(entry);
    size += length;
  }

  if (batch.length > 0) batches.push(batch);

  return batches;
}
