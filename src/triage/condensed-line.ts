import type { SessionMessage } from 'claude-code';

import { formatTime } from './format-time';

export function condensedLine(
  role: SessionMessage['role'],
  gist: string,
  seenAt: number | undefined,
  id: string,
): SessionMessage {
  const at = seenAt === undefined ? '' : ` ${formatTime(seenAt)}`;

  return { role, text: `[condensed${at}] ${gist} (original: recall ${id})`, toolUses: [] };
}
