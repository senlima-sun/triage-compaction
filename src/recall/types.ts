import type { MatchedHook } from 'claude-code';

import type { RECALL_TOOL } from './constants';

export type RecallHook = MatchedHook<'tool.call', { tool: typeof RECALL_TOOL }>;
