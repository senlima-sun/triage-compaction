import { formatTime } from './format-time';
import { renderEntry } from './render-entry';
import type { Ledger, TriageEntry } from './types';

const opened = (at: number | undefined): string =>
  at === undefined ? '' : ` (opened ${formatTime(at)})`;

export function renderPrompt(ledger: Ledger, batch: readonly TriageEntry[], now: number): string {
  const open = Object.entries(ledger.episodes)
    .filter(([, episode]) => episode.status === 'open')
    .map(([id, episode]) => `- ${id}${opened(episode.openedAt)}: ${episode.title}`);

  const since = ledger.focusSince === undefined ? '' : ` (since ${formatTime(ledger.focusSince)})`;

  return [
    `Now: ${formatTime(now)}`,
    '',
    'Session:',
    `- goal: ${ledger.goal ?? '(not set)'}`,
    `- focus: ${ledger.focus ?? '(not set)'}${since}`,
    '',
    'Open episodes:',
    ...(open.length > 0 ? open : ['(none)']),
    '',
    'Messages:',
    ...batch.map((entry) => renderEntry(entry, ledger.seenAt[entry.fingerprint] ?? now)),
  ].join('\n');
}
