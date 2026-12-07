import type { SessionMessage } from 'claude-code';

import { stateLine, type Ledger } from '../triage/index';
import { stateLineAt } from './state-line-at';

export function withStateLine(
  messages: readonly SessionMessage[],
  ledger: Ledger | undefined,
  preserveRecentMessages: number,
  now: number,
): SessionMessage[] {
  const state = ledger && stateLine(ledger, now);
  const at = state ? stateLineAt(messages, preserveRecentMessages) : undefined;

  return state && at !== undefined ? messages.toSpliced(at, 0, state) : [...messages];
}
