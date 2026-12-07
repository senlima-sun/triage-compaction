import type { SessionMessage } from 'claude-code';

import { STATE_LINE_PATTERN } from './constants';

export const isStateLine = (message: SessionMessage): boolean =>
  message.role === 'assistant' &&
  message.toolUses.length === 0 &&
  STATE_LINE_PATTERN.test(message.text);
