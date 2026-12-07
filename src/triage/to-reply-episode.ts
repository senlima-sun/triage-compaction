import { isRecord } from './is-record';
import type { ReplyEpisode } from './types';

export function toReplyEpisode(value: unknown): ReplyEpisode | undefined {
  if (!isRecord(value) || typeof value.id !== 'string') return undefined;

  const { id, title, status, outcome } = value;

  return {
    id,
    ...(typeof title === 'string' && title && { title }),
    ...((status === 'open' || status === 'resolved') && { status }),
    ...(typeof outcome === 'string' && outcome && { outcome }),
  };
}
