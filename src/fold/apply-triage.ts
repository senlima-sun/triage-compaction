import type { SessionMessage } from 'claude-code';

import { condensedId, fingerprint, foldLine, foldLineEpisode, type Ledger } from '../triage/index';
import { condensedHeader } from './condensed-header';
import { condensedLineOf } from './condensed-line-of';
import { ARCHIVE_ENTRY_SEPARATOR, CONDENSED_ARCHIVE, NOISE_ARCHIVE } from './constants';
import { dropBuckets } from './drop-buckets';
import { renderMessage } from './render-message';
import { renderToolResult } from './render-tool-result';
import type { ApplyTriageOptions, ArchiveName, PendingFold, TriageApplied } from './types';
import { withFoldLines } from './with-fold-lines';
import { withResults } from './with-results';

export function applyTriage(
  messages: readonly SessionMessage[],
  ledger: Ledger,
  options: ApplyTriageOptions,
): TriageApplied {
  const { buckets, heldCalls } = dropBuckets(messages, ledger, options.preserveRecentMessages);
  const standingFolds = new Set(messages.map(foldLineEpisode).filter((id) => id !== undefined));
  const folded = new Set<ArchiveName>();
  const entries: Record<ArchiveName, string[]> = {};
  const kept: SessionMessage[] = [];
  const folds: PendingFold[] = [];
  let droppedNoise = 0;
  let condensed = 0;

  const callBuckets = new Map(
    messages.flatMap((message, index) => {
      const bucket = buckets[index];

      return bucket === undefined
        ? []
        : message.toolUses.map((use) => [use.tool_use_id, bucket] as const);
    }),
  );

  const archive = (bucket: ArchiveName, text: string) => {
    (entries[bucket] ??= []).push(text);
  };

  messages.forEach((message, index) => {
    const bucket = buckets[index];
    const results = message.toolResults ?? [];
    const standing = results.filter((result) => !callBuckets.has(result.tool_use_id));

    for (const result of results) {
      const callBucket = callBuckets.get(result.tool_use_id);
      if (callBucket !== undefined) archive(callBucket, renderToolResult(result));
    }

    if (bucket === undefined) {
      const isEmpty = !message.text && message.toolUses.length === 0 && standing.length === 0;

      if (standing.length === results.length) kept.push(message);
      else if (!isEmpty) kept.push(withResults(message, standing));

      return;
    }

    if (bucket === CONDENSED_ARCHIVE) {
      const line = condensedLineOf(message, ledger);
      const header = condensedHeader(condensedId(fingerprint(message)));

      archive(bucket, `${header}\n${line.text}\n${renderMessage(message)}`);
      kept.push(line);
      condensed += 1;

      return;
    }

    archive(bucket, renderMessage(message));

    if (standing.length > 0) {
      kept.push(withResults({ ...message, text: '', toolUses: [] }, standing));
    }

    const episode = ledger.episodes[bucket];

    if (bucket === NOISE_ARCHIVE) droppedNoise += 1;
    else if (episode && !folded.has(bucket)) {
      folded.add(bucket);
      if (!standingFolds.has(bucket))
        folds.push({ at: kept.length, line: foldLine(bucket, episode) });
    }
  });

  const archives = Object.fromEntries(
    Object.entries(entries).map(([name, texts]) => [
      name,
      `${texts.join(ARCHIVE_ENTRY_SEPARATOR)}\n`,
    ]),
  );

  return {
    messages: withFoldLines(kept, folds, options.preserveRecentMessages),
    archives,
    folded: folded.size,
    droppedNoise,
    condensed,
    heldCalls,
  };
}
