import type { SessionMessage } from 'claude-code';

import { fingerprint, isCondensed, isTextOnly, type Ledger } from '../triage/index';
import { CONDENSED_ARCHIVE, NOISE_ARCHIVE } from './constants';
import type { ArchiveName } from './types';

export function bucketOf(message: SessionMessage, ledger: Ledger): ArchiveName | undefined {
  const label = ledger.labels[fingerprint(message)];
  // Ledgers from before the user-noise rule can still hold a user's bare approval as noise.
  if (label === 'noise') return message.role === 'user' ? undefined : NOISE_ARCHIVE;
  if (isCondensed(label)) return isTextOnly(message) ? CONDENSED_ARCHIVE : undefined;
  if (typeof label !== 'object') return undefined;

  return ledger.episodes[label.episode]?.status === 'resolved' ? label.episode : undefined;
}
