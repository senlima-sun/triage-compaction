import type { ToolResultSummary } from 'claude-code';

export const renderToolResult = (result: ToolResultSummary): string =>
  `← ${result.tool_use_id}${result.isError ? ' error' : ''}\n${result.text}`;
