import type { SessionMessage } from 'claude-code';

import { MESSAGE_TEXT_MAX_CHARS } from './constants';
import { isCondensed } from './is-condensed';
import { isTextOnly } from './is-text-only';
import type { Label } from './types';

export function guardedLabel(label: Label | undefined, message: SessionMessage): Label | undefined {
  if (label === 'noise' && message.role === 'user') return 'keep';
  if (!isCondensed(label)) return label;

  const isShorter = label.gist.length < message.text.length / 2;
  const wasSeenWhole = message.text.length <= MESSAGE_TEXT_MAX_CHARS;

  return isTextOnly(message) && isShorter && wasSeenWhole ? label : 'keep';
}
