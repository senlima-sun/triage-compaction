import { isRecord } from './is-record';
import { parseJsonObject } from './parse-json-object';
import { toReplyEpisode } from './to-reply-episode';
import { toSessionState } from './to-session-state';
import type { TriageReply } from './types';

const isTextPair = (pair: [string, unknown]): pair is [string, string] =>
  typeof pair[1] === 'string';

export function parseReply(text: string): TriageReply | null {
  const body = parseJsonObject(text);
  if (!isRecord(body) || !isRecord(body.labels)) return null;
  if (body.episodes !== undefined && !Array.isArray(body.episodes)) return null;

  const session = toSessionState(body.session);
  const gists = isRecord(body.gists) ? Object.entries(body.gists).filter(isTextPair) : [];

  return {
    labels: Object.fromEntries(Object.entries(body.labels).filter(isTextPair)),
    episodes: (body.episodes ?? []).flatMap((episode: unknown) => toReplyEpisode(episode) ?? []),
    ...(gists.length > 0 && { gists: Object.fromEntries(gists) }),
    ...(session && { session }),
  };
}
