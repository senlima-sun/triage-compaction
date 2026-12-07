import type { SessionMessage, ToolResultSummary } from 'claude-code';

export const withResults = (
  message: SessionMessage,
  toolResults: ToolResultSummary[],
): SessionMessage => ({
  role: message.role,
  text: message.text,
  toolUses: message.toolUses,
  ...(toolResults.length > 0 && { toolResults }),
});
