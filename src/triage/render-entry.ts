import { clip } from './clip';
import { MESSAGE_TEXT_MAX_CHARS } from './constants';
import { formatTime } from './format-time';
import { renderToolUse } from './render-tool-use';
import type { TriageEntry } from './types';

export function renderEntry({ id, message }: TriageEntry, at: number): string {
  const text = clip(message.text, MESSAGE_TEXT_MAX_CHARS);
  const tools = message.toolUses.map((use) => `  ${renderToolUse(use)}`);

  return [`[${id} ${formatTime(at)}] ${message.role}:${text ? ` ${text}` : ''}`, ...tools].join(
    '\n',
  );
}
