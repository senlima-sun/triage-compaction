import type { SessionMessage } from 'claude-code';

import { messageChars } from '../../vendor/fast-jev/src/compact';

const chars = (messages: readonly SessionMessage[]): number =>
  messages.reduce((sum, message) => sum + messageChars(message), 0);

export function totalReduction(
  before: readonly SessionMessage[],
  after: readonly SessionMessage[],
): number {
  const original = chars(before);

  return original === 0 ? 0 : (original - chars(after)) / original;
}
