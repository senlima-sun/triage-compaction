import type { Settings } from 'claude-code';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

export function settingsApiKey({ env }: Settings): string | undefined {
  const value = isRecord(env) ? env['TYPESAFE_API_KEY'] : undefined;

  return typeof value === 'string' && value ? value : undefined;
}
