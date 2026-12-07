import type { ToolResultSummary } from 'claude-code';

import type { ToolResult } from '../../vendor/fast-jev/src/types';

export const toolResultSummary = (result: ToolResult): ToolResultSummary => ({
  tool_use_id: result.tool_use_id,
  text: result.text,
  isError: result.isError ?? false,
});
