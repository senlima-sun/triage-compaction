import type { SessionMessage } from 'claude-code';

import { insertionPoints } from '../fold/index';

export function stateLineAt(
  messages: readonly SessionMessage[],
  preserveRecentMessages: number,
): number | undefined {
  const target = messages.length - preserveRecentMessages;
  const points = insertionPoints(messages);

  return points.findLast((index) => index <= target) ?? points.find((index) => index > target);
}
