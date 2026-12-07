import type { EpisodeResolver } from './episode-resolver';
import type { Label } from './types';

export function labelOf(
  value: string | undefined,
  gist: string | undefined,
  resolve: EpisodeResolver,
): Label | undefined {
  if (value === undefined) return undefined;
  if (value === 'noise' || value === 'keep') return value;

  if (value === 'condense') {
    const line = gist?.replaceAll(/\s+/g, ' ').trim();

    return line ? { gist: line } : 'keep';
  }

  const episode = resolve(value);

  return episode ? { episode } : undefined;
}
