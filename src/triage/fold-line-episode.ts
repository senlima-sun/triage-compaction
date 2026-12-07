import type { SessionMessage } from 'claude-code';

import { FOLD_LINE_PATTERN } from './constants';
import { isFoldLine } from './is-fold-line';
import type { EpisodeId } from './types';

export const foldLineEpisode = (message: SessionMessage): EpisodeId | undefined =>
  isFoldLine(message) ? FOLD_LINE_PATTERN.exec(message.text)?.[1] : undefined;
