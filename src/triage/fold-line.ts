import type { SessionMessage } from 'claude-code';

import { formatTime } from './format-time';
import type { Episode, EpisodeId } from './types';

export function foldLine(id: EpisodeId, episode: Episode): SessionMessage {
  const outcome = episode.outcome ? ` → ${episode.outcome}` : '';
  const at = episode.resolvedAt === undefined ? '' : ` ${formatTime(episode.resolvedAt)}`;

  return {
    role: 'assistant',
    text: `[${id} resolved${at}] ${episode.title}${outcome} (original: recall ${id})`,
    toolUses: [],
  };
}
