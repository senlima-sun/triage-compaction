import type { SessionMessage } from 'claude-code';

export const hasNoTools = (message: SessionMessage): boolean =>
  message.toolUses.length === 0 && (message.toolResults?.length ?? 0) === 0;
