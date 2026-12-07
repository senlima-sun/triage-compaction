import type { Episode, ReplyEpisode } from './types';

export function updatedEpisode(current: Episode, update: ReplyEpisode, isNew: boolean): Episode {
  const outcome = update.outcome ?? current.outcome;

  return {
    ...current,
    title: isNew && update.title ? update.title : current.title,
    status: update.status ?? current.status,
    ...(outcome !== undefined && { outcome }),
  };
}
