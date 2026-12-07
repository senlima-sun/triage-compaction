import { EPISODE_LABEL_PREFIX } from '../triage/index';
import type { TriageEntry, TriageReply } from '../triage/index';

const isUsable = (value: string | undefined): boolean =>
  value === 'keep' ||
  value === 'noise' ||
  value === 'condense' ||
  (value?.startsWith(EPISODE_LABEL_PREFIX) ?? false);

/** A reply that labels none of the batch is a failed one, however well it parsed. */
export const labeledReply = (
  reply: TriageReply | null,
  batch: readonly TriageEntry[],
): TriageReply | null =>
  reply && batch.some((entry) => isUsable(reply.labels[entry.id])) ? reply : null;
