import type { SessionMessage } from 'claude-code';

import { isPinned } from '../../vendor/fast-jev/src/state';
import { isCondensedLine, isFoldLine, type Ledger } from '../triage/index';
import { bucketOf } from './bucket-of';
import { STAMPED_ARCHIVES } from './constants';
import type { DropPlan } from './types';

export function dropBuckets(
  messages: readonly SessionMessage[],
  ledger: Ledger,
  preserveRecentMessages: number,
): DropPlan {
  const pinned = (index: number) => isPinned(index, messages.length, preserveRecentMessages);

  const pinnedResults = new Set(
    messages.flatMap((message, index) =>
      pinned(index) ? (message.toolResults ?? []).map((result) => result.tool_use_id) : [],
    ),
  );

  const isProtected = (message: SessionMessage, index: number) =>
    pinned(index) || message.toolUses.some((use) => pinnedResults.has(use.tool_use_id));

  // An episode with any protected message stays whole: a half-folded episode misleads the model.
  const heldEpisodes = new Set(
    messages.flatMap((message, index) => {
      const bucket = isProtected(message, index) ? bucketOf(message, ledger) : undefined;

      return bucket === undefined || bucket in STAMPED_ARCHIVES ? [] : [bucket];
    }),
  );

  const buckets = messages.map((message, index) => {
    if (isProtected(message, index) || isFoldLine(message) || isCondensedLine(message)) {
      return undefined;
    }

    const bucket = bucketOf(message, ledger);

    return bucket !== undefined && heldEpisodes.has(bucket) ? undefined : bucket;
  });

  const heldCalls = messages.flatMap((message) => {
    const bucket = bucketOf(message, ledger);
    if (bucket === undefined || !heldEpisodes.has(bucket)) return [];

    return [
      ...message.toolUses.map((use) => use.tool_use_id),
      ...(message.toolResults ?? []).map((result) => result.tool_use_id),
    ];
  });

  return { buckets, heldCalls };
}
