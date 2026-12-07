import type { CompactOptions } from '../../vendor/fast-jev/src/types';

export type HookConfig = CompactOptions & {
  apiKey?: string;
  compactAtPercent: number;
  minReductionRatio: number;
  model: string;
  triageModel: string;
};
