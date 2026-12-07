import type { SessionMessage } from 'claude-code';
import { expect, test } from 'claude-code/testing';

import { detachResultHandles } from './detach-result-handles';

test('detachResultHandles rebuilds every tool_result message and keeps the rest as they are', () => {
  const call: SessionMessage = {
    role: 'assistant',
    text: '',
    toolUses: [{ tool_use_id: 't1', tool: 'Read', input: {} }],
    handle: 'h-call',
  };

  const result: SessionMessage = {
    role: 'user',
    text: '',
    toolUses: [],
    toolResults: [{ tool_use_id: 't1', text: 'ok', isError: false }],
    handle: 'h-result',
  };

  const [keptCall, rebuilt] = detachResultHandles([call, result]);

  expect(keptCall).toBe(call);
  expect(rebuilt).toEqual({
    role: 'user',
    text: '',
    toolUses: [],
    toolResults: [{ tool_use_id: 't1', text: 'ok', isError: false }],
  });
});
