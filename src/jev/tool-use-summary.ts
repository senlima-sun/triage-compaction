import type { ToolUseSummary } from 'claude-code';

import type { ToolUse } from '../../vendor/fast-jev/src/types';

export function toolUseSummary(tool: ToolUse): ToolUseSummary {
  return {
    tool_use_id: tool.tool_use_id,
    tool: tool.tool,
    input: tool.input,
    ...(tool.text !== undefined && { text: tool.text }),
    ...(tool.isError && { isError: true }),
  };
}
