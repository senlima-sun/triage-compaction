import type { SessionMessage } from 'claude-code';

import { formatTime } from './format-time';
import type { Ledger } from './types';

export function stateLine(
  { goal, focus, focusSince }: Pick<Ledger, 'goal' | 'focus' | 'focusSince'>,
  now: number,
): SessionMessage | undefined {
  const since = focusSince === undefined ? '' : ` (since ${formatTime(focusSince)})`;
  const parts = [goal && `Goal: ${goal}`, focus && `Focus now${since}: ${focus}`].filter(Boolean);
  if (parts.length === 0) return undefined;

  return {
    role: 'assistant',
    text: `[session state ${formatTime(now)}] ${parts.join(' | ')}`,
    toolUses: [],
  };
}
