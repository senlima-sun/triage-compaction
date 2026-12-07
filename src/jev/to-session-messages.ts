import type { SessionMessage, ToolResultSummary, ToolUseSummary } from 'claude-code';

import type { Message, ToolResult, ToolUse } from '../../vendor/fast-jev/src/types';
import { toolResultSummary } from './tool-result-summary';
import { toolUseSummary } from './tool-use-summary';

export function toSessionMessages(
  input: readonly SessionMessage[],
  output: readonly Message[],
): SessionMessage[] {
  const messages = new Map<Message, SessionMessage>();
  const uses = new Map<ToolUse, ToolUseSummary>();
  const results = new Map<ToolResult, ToolResultSummary>();

  for (const message of input) {
    messages.set(message, message);
    for (const tool of message.toolUses) uses.set(tool, tool);
    for (const result of message.toolResults ?? []) results.set(result, result);
  }

  return output.map((message) => {
    const own = messages.get(message);
    if (own) return own;

    const toolResults = (message.toolResults ?? []).map(
      (result) => results.get(result) ?? toolResultSummary(result),
    );

    return {
      role: message.role,
      text: message.text,
      toolUses: message.toolUses.map((tool) => uses.get(tool) ?? toolUseSummary(tool)),
      ...(toolResults.length > 0 && { toolResults }),
    };
  });
}
