import type { SessionMessage } from 'claude-code';

import { CONDENSED_LINE_PATTERN } from './constants';
import { hasNoTools } from './has-no-tools';

export const isCondensedLine = (message: SessionMessage): boolean =>
  hasNoTools(message) && CONDENSED_LINE_PATTERN.test(message.text);
