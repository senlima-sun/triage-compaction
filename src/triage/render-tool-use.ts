import type { ToolUseSummary } from 'claude-code';

import { clip } from './clip';
import { TOOL_INPUT_VALUE_MAX_CHARS, TOOL_RESULT_HEAD_CHARS } from './constants';

const inputValue = (value: unknown): string =>
  clip(typeof value === 'string' ? value : JSON.stringify(value), TOOL_INPUT_VALUE_MAX_CHARS);

const outcome = (use: ToolUseSummary): string =>
  use.text === undefined ? 'pending' : `${use.isError ? 'error' : 'ok'} ${use.text.length}ch`;

export function renderToolUse(use: ToolUseSummary): string {
  const args = Object.entries(use.input).map(([key, value]) => `${key}=${inputValue(value)}`);
  const call = [use.tool, ...args].join(' ');
  const head = use.text ? clip(use.text, TOOL_RESULT_HEAD_CHARS) : '';

  return head ? `${call} → ${outcome(use)}\n    ${head}` : `${call} → ${outcome(use)}`;
}
