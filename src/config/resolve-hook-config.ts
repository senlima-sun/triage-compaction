import type { PluginOptions } from 'claude-code';

import type { CompactOptions } from '../../vendor/fast-jev/src/types';
import { HOOK_DEFAULTS, NUMERIC_COMPACT_OPTIONS } from './constants';
import type { HookConfig } from './types';

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isText = (value: unknown): value is string => typeof value === 'string' && value.length > 0;

export function resolveHookConfig(options: PluginOptions): HookConfig {
  const numbers: Partial<Omit<CompactOptions, 'goal'>> = {};

  for (const key of NUMERIC_COMPACT_OPTIONS) {
    const value = options[key];
    if (isNumber(value)) numbers[key] = value;
  }

  const compactAtPercent = options['compactAtPercent'];
  const minReductionRatio = options['minReductionRatio'];
  const model = options['model'];
  const triageModel = options['triageModel'];
  const apiKey = options['apiKey'];
  const goal = options['goal'];

  return {
    ...numbers,
    compactAtPercent: isNumber(compactAtPercent)
      ? compactAtPercent
      : HOOK_DEFAULTS.compactAtPercent,
    minReductionRatio: isNumber(minReductionRatio)
      ? minReductionRatio
      : HOOK_DEFAULTS.minReductionRatio,
    model: isText(model) ? model : HOOK_DEFAULTS.model,
    triageModel: isText(triageModel) ? triageModel : HOOK_DEFAULTS.triageModel,
    ...(isText(apiKey) && { apiKey }),
    ...(isText(goal) && { goal }),
  };
}
