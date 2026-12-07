import type { ModelUsage } from 'claude-code';

/** Share of the last response's input the prompt cache served, or undefined before one. */
export function cacheHit(usage: ModelUsage | null | undefined): number | undefined {
  if (!usage) return undefined;

  const total =
    usage.input_tokens + usage.cache_read_input_tokens + usage.cache_creation_input_tokens;

  return total > 0 ? usage.cache_read_input_tokens / total : undefined;
}
