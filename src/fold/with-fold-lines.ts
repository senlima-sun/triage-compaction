import type { SessionMessage } from 'claude-code';

import { insertionPoints } from './insertion-points';
import type { PendingFold } from './types';

/**
 * Puts each fold line before the next user prompt after where its episode was. It stays out of
 * the pinned tail when it can, then falls back to an earlier prompt, then to one in the tail.
 */
export function withFoldLines(
  messages: readonly SessionMessage[],
  folds: readonly PendingFold[],
  preserveRecentMessages: number,
): SessionMessage[] {
  const points = insertionPoints(messages);
  const tailStart = messages.length - preserveRecentMessages;
  const placed = new Map<number, SessionMessage[]>();

  for (const { at, line } of folds) {
    const point =
      points.find((index) => index >= at && index <= tailStart) ??
      points.findLast((index) => index < at) ??
      points.find((index) => index >= at);

    if (point !== undefined) placed.set(point, [...(placed.get(point) ?? []), line]);
  }

  return [
    ...messages.flatMap((message, index) => [...(placed.get(index) ?? []), message]),
    ...(placed.get(messages.length) ?? []),
  ];
}
