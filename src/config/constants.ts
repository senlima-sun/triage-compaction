import { DEFAULT_MODEL } from '../../vendor/fast-jev/src/request';

export const HOOK_DEFAULTS = {
  compactAtPercent: 60,
  minReductionRatio: 0.25,
  model: DEFAULT_MODEL,
  triageModel: 'sonnet',
};

export const NUMERIC_COMPACT_OPTIONS = [
  'keepThreshold',
  'preserveRecentMessages',
  'maxStateTokens',
  'maxRequestTokens',
  'truncateHeadChars',
] as const;
