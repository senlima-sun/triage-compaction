import { EPISODE_LABEL_PREFIX, NEW_EPISODE_PREFIX } from './constants';
import type { Episode, EpisodeId } from './types';

export type EpisodeResolver = (ref: string) => EpisodeId | undefined;

export function episodeResolver(
  original: Readonly<Record<EpisodeId, Episode>>,
  episodes: Record<EpisodeId, Episode>,
  taken: ReadonlySet<EpisodeId>,
): EpisodeResolver {
  const created = new Map<string, EpisodeId>();

  const create = (slug: string): EpisodeId => {
    let number = 1;

    while (`ep-${number}` in episodes || taken.has(`ep-${number}`)) number += 1;

    const id = `ep-${number}`;

    created.set(slug, id);
    episodes[id] = { title: slug, status: 'open' };

    return id;
  };

  return (ref) => {
    if (ref.startsWith(NEW_EPISODE_PREFIX)) {
      const slug = ref.slice(NEW_EPISODE_PREFIX.length);

      return slug ? (created.get(slug) ?? create(slug)) : undefined;
    }

    const id = ref.startsWith(EPISODE_LABEL_PREFIX) ? ref.slice(EPISODE_LABEL_PREFIX.length) : ref;

    return original[id]?.status === 'open' ? id : undefined;
  };
}
