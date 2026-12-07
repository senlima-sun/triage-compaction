import { expect, test } from 'claude-code/testing';

import { foldLine } from './fold-line';
import { isFoldLine } from './is-fold-line';

test('foldLine names the episode, its outcome and how to recall it', () => {
  const line = foldLine('ep-4', { title: 'Fix auth', status: 'resolved', outcome: 'use <' });

  expect(line.text).toBe('[ep-4 resolved] Fix auth → use < (original: recall ep-4)');
  expect(isFoldLine(line)).toBe(true);
});

test('isFoldLine rejects user text and tool calls that merely look like one', () => {
  const text = '[ep-4 resolved] Fix auth test';

  expect(isFoldLine({ role: 'user', text, toolUses: [] })).toBe(false);

  expect(
    isFoldLine({
      role: 'assistant',
      text,
      toolUses: [{ tool_use_id: 't1', tool: 'Read', input: {} }],
    }),
  ).toBe(false);
});
