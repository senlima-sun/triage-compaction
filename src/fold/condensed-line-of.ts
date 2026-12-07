import type { SessionMessage } from 'claude-code';

import { condensedId, condensedLine, fingerprint, isCondensed, type Ledger } from '../triage/index';

export function condensedLineOf(message: SessionMessage, ledger: Ledger): SessionMessage {
  const print = fingerprint(message);
  const label = ledger.labels[print];

  return isCondensed(label)
    ? condensedLine(message.role, label.gist, ledger.seenAt[print], condensedId(print))
    : message;
}
