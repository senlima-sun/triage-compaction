import { EMPTY_TALLY } from './constants';
import { episodeResolver } from './episode-resolver';
import { guardedLabel } from './guarded-label';
import { labelOf } from './label-of';
import { stampedEpisode } from './stamped-episode';
import type { EpisodeId, Label, Ledger, TriageEntry, TriageReply, TriageTally } from './types';
import { updatedEpisode } from './updated-episode';

const tallyKey = (label: Label | undefined): keyof TriageTally => {
  if (label === 'noise') return 'noise';

  return typeof label === 'object' && 'episode' in label ? 'episode' : 'keep';
};

export function mergeReply(
  ledger: Ledger,
  batch: readonly TriageEntry[],
  reply: TriageReply,
  seenAt: number,
  updatedAt: number,
  taken: ReadonlySet<EpisodeId>,
): { ledger: Ledger; tally: TriageTally } {
  const labels = { ...ledger.labels };
  const seen = { ...ledger.seenAt };
  const episodes = { ...ledger.episodes };
  const resolve = episodeResolver(ledger.episodes, episodes, taken);
  const tally = { ...EMPTY_TALLY };

  for (const entry of batch) {
    const label = guardedLabel(
      labelOf(reply.labels[entry.id], reply.gists?.[entry.id], resolve),
      entry.message,
    );

    if (label) labels[entry.fingerprint] = label;
    seen[entry.fingerprint] ??= seenAt;
    tally[tallyKey(label)] += 1;
  }

  for (const update of reply.episodes) {
    const id = resolve(update.id);
    const current = id === undefined ? undefined : episodes[id];

    if (id !== undefined && current) {
      episodes[id] = updatedEpisode(current, update, !(id in ledger.episodes));
    }
  }

  for (const [id, episode] of Object.entries(episodes)) {
    episodes[id] = stampedEpisode(episode, ledger.episodes[id], seenAt, updatedAt);
  }

  tally.resolved = Object.entries(episodes).filter(
    ([id, episode]) => episode.status === 'resolved' && ledger.episodes[id]?.status !== 'resolved',
  ).length;

  const goal = reply.session?.goal || ledger.goal;
  const focus = reply.session?.focus ?? ledger.focus;
  const focusSince = focus === ledger.focus ? ledger.focusSince : updatedAt;

  return {
    ledger: {
      ...(goal && { goal }),
      ...(focus && { focus }),
      ...(focus && focusSince !== undefined && { focusSince }),
      labels,
      seenAt: seen,
      episodes,
      triaged: [...ledger.triaged, ...batch.map((entry) => entry.fingerprint)],
      updatedAt,
    },
    tally,
  };
}
