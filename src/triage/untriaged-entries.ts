import type { SessionMessage } from 'claude-code';

import { fingerprint } from './fingerprint';
import { isCondensedLine } from './is-condensed-line';
import { isFoldLine } from './is-fold-line';
import { isStateLine } from './is-state-line';
import type { Ledger, TriageEntry } from './types';

const isLabelable = (message: SessionMessage): boolean =>
  message.text.trim().length > 0 || message.toolUses.length > 0;

export function untriagedEntries(
  messages: readonly SessionMessage[],
  ledger: Ledger,
): TriageEntry[] {
  const seen = new Set(ledger.triaged);
  const entries: TriageEntry[] = [];

  messages.forEach((message, index) => {
    if (!isLabelable(message) || isFoldLine(message) || isStateLine(message)) return;
    if (isCondensedLine(message)) return;

    const print = fingerprint(message);
    if (seen.has(print)) return;

    seen.add(print);
    entries.push({ id: `m${index}`, fingerprint: print, message });
  });

  return entries;
}
