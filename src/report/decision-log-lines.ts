import type { CompactResult } from '../../vendor/fast-jev/src/types';
import { UI_LOG_MAX_CHARS } from './constants';
import { decisionLog } from './decision-log';

export function decisionLogLines(
  result: CompactResult,
  maxChars: number = UI_LOG_MAX_CHARS,
): string[] {
  const entries = decisionLog(result).split(' ').filter(Boolean);
  if (entries.length === 0) return [];

  const chunks: string[] = [];
  let current = '';

  for (const entry of entries) {
    const joined = current ? `${current} ${entry}` : entry;

    if (current && joined.length > maxChars - 24) {
      chunks.push(current);
      current = entry;
    } else current = joined;
  }

  chunks.push(current);

  return chunks.map((chunk, index) =>
    chunks.length === 1
      ? `decisions: ${chunk}`
      : `decisions (${index + 1}/${chunks.length}): ${chunk}`,
  );
}
