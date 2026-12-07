import type { SessionMessage } from 'claude-code';

import { FOLD_LINE_PATTERN } from './constants';

export const isFoldLine = (message: SessionMessage): boolean =>
  message.role === 'assistant' &&
  message.toolUses.length === 0 &&
  FOLD_LINE_PATTERN.test(message.text);
