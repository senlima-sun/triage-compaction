import type { SessionMessage } from 'claude-code';

export function renderMessage(message: SessionMessage): string {
  const calls = message.toolUses.map(
    (use) => `→ ${use.tool} ${use.tool_use_id} ${JSON.stringify(use.input)}`,
  );

  return [`[${message.role}]`, message.text, ...calls].filter(Boolean).join('\n');
}
