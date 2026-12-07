import type { Episode } from './types';

export function stampedEpisode(
  episode: Episode,
  before: Episode | undefined,
  openedAt: number,
  resolvedAt: number,
): Episode {
  const isResolvedNow = episode.status === 'resolved' && before?.status !== 'resolved';

  return {
    ...episode,
    ...(!before && { openedAt }),
    ...(isResolvedNow && { resolvedAt }),
  };
}
