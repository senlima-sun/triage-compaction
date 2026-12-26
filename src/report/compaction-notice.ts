import type { CompactResult } from '../../vendor/fast-jev/src/types';
import type { TriageApplied } from '../fold/index';
import { percent } from './percent';

export type CompactionOutcome = {
  before: number;
  after: number;
  reduction: number;
  minReduction: number;
  isFallback: boolean;
  isSubagent: boolean;
  applied?: Pick<TriageApplied, 'folded' | 'condensed' | 'droppedNoise'>;
  tools?: Pick<CompactResult['stats'], 'callsDropped' | 'resultsDropped'>;
  /** Steps that did not run, each with its reason. */
  skipped: string[];
};

const counted = (verb: string, count: number, noun: string): string =>
  count > 0 ? `${verb} ${count} ${noun}${count === 1 ? '' : 's'}` : '';

const sentence = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;

/** What a person reads after a compaction: `headline` alone in the toast, both in the transcript. */
export function compactionNotice(outcome: CompactionOutcome): { headline: string; text: string } {
  const { before, after, minReduction, isFallback, isSubagent, applied, tools, skipped } = outcome;
  const cut = percent(Math.max(0, outcome.reduction));
  const who = isSubagent ? 'Subagent compacted' : 'Compacted';

  if (isFallback) {
    const headline = `${who} with the built-in summary: trimming alone frees only ${cut}, below the ${percent(minReduction)} minimum.`;

    return { headline, text: [headline, ...skipped.map(sentence)].join(' ') };
  }

  const headline = `${who}: ${cut} smaller, ${before} → ${after} messages.`;

  const done = [
    counted('folded', applied?.folded ?? 0, 'finished episode'),
    counted('condensed', applied?.condensed ?? 0, 'long message'),
    counted('dropped', applied?.droppedNoise ?? 0, 'noise message'),
    counted('removed', tools?.callsDropped ?? 0, 'old tool call'),
    counted('shortened', tools?.resultsDropped ?? 0, 'tool result'),
  ].filter(Boolean);

  const details = done.length > 0 ? [sentence(done.join(', '))] : [];

  return { headline, text: [headline, ...details, ...skipped.map(sentence)].join(' ') };
}
