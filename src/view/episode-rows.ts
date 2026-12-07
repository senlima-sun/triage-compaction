import type { EpisodeView } from '../../types/index.d';
import { MAX_EPISODE_ROWS } from './constants';

const latest = (episode: EpisodeView): number => episode.resolvedAt ?? episode.openedAt ?? 0;

/** Open episodes first, newest first, then resolved ones by when they ended. */
export function episodeRows(
  episodes: readonly EpisodeView[],
  maxRows: number = MAX_EPISODE_ROWS,
): { rows: EpisodeView[]; hidden: number } {
  const sorted = episodes.toSorted(
    (a, b) => Number(b.status === 'open') - Number(a.status === 'open') || latest(b) - latest(a),
  );

  return { rows: sorted.slice(0, maxRows), hidden: Math.max(0, sorted.length - maxRows) };
}
