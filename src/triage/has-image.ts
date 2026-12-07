import type { SessionMessage } from 'claude-code';

import { IMAGE_PLACEHOLDER_PATTERN } from './constants';

export const hasImage = (message: SessionMessage): boolean =>
  IMAGE_PLACEHOLDER_PATTERN.test(message.text);
