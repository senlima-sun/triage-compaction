import { TRIAGE_MIN_CHARS, TRIAGE_MIN_MESSAGES } from './constants';
import { renderEntry } from './render-entry';
import type { TriageEntry } from './types';

/** Waits for enough new messages to fill one call, unless a compaction needs the labels now. */
export function isTriageDue(entries: readonly TriageEntry[], isUrgent: boolean): boolean {
  if (entries.length === 0) return false;
  if (isUrgent || entries.length >= TRIAGE_MIN_MESSAGES) return true;

  return entries.reduce((sum, entry) => sum + renderEntry(entry, 0).length, 0) >= TRIAGE_MIN_CHARS;
}
