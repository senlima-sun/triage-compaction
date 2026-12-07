import type { SessionMessage } from 'claude-code';

import { hasImage } from './has-image';
import { hasNoTools } from './has-no-tools';

export const isTextOnly = (message: SessionMessage): boolean =>
  hasNoTools(message) && !hasImage(message);
