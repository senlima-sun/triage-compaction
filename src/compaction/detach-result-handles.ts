import type { SessionMessage } from 'claude-code';

export const detachResultHandles = (messages: readonly SessionMessage[]): SessionMessage[] =>
  messages.map((message) => {
    if (!message.toolResults) return message;

    const { handle: _handle, ...detached } = message;

    return detached;
  });
