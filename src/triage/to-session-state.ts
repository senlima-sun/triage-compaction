import { isRecord } from './is-record';
import type { SessionState } from './types';

const textOf = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');

export function toSessionState(value: unknown): SessionState | undefined {
  if (!isRecord(value)) return undefined;

  const goal = textOf(value.goal);
  const focus = typeof value.focus === 'string' ? value.focus.trim() : undefined;

  return goal || focus !== undefined
    ? { ...(goal && { goal }), ...(focus !== undefined && { focus }) }
    : undefined;
}
