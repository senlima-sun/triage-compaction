import type { SessionMessage } from 'claude-code';

const isPrompt = (message: SessionMessage): boolean =>
  message.role === 'user' && (message.toolResults?.length ?? 0) === 0;

/**
 * Indices where a synthetic row may go. Claude Code splits one API message into several rows,
 * so only the spot right before a user prompt row never splits a message from its tool results.
 * Without a prompt, the end is the only spot, unless the last row still waits for a result.
 */
export function insertionPoints(messages: readonly SessionMessage[]): number[] {
  const prompts = messages.flatMap((message, index) =>
    index > 0 && isPrompt(message) ? [index] : [],
  );
  if (prompts.length > 0) return prompts;

  const last = messages.at(-1);

  return last?.role === 'assistant' && last.toolUses.length > 0 ? [] : [messages.length];
}
