import { expect, test } from 'claude-code/testing';

import { renderToolUse } from './render-tool-use';

test('renderToolUse shows the call, its outcome and the head of the result', () => {
  const text = `line one\n${'x'.repeat(480 - 9)}`;
  const line = renderToolUse({
    tool_use_id: 't1',
    tool: 'Read',
    input: { file_path: 'src/a.ts' },
    text,
  });

  expect(line.startsWith('Read file_path=src/a.ts → ok 480ch\n    line one x')).toBe(true);
  expect(line.endsWith('…')).toBe(true);
  expect(line.split('\n')[1]?.length).toBe(4 + 300 + 1);
});

test('renderToolUse marks errors and calls still in flight', () => {
  expect(
    renderToolUse({
      tool_use_id: 't1',
      tool: 'Bash',
      input: { command: 'ls' },
      text: 'nope',
      isError: true,
    }),
  ).toBe('Bash command=ls → error 4ch\n    nope');
  expect(
    renderToolUse({ tool_use_id: 't2', tool: 'Grep', input: { pattern: 'a', path: '.' } }),
  ).toBe('Grep pattern=a path=. → pending');
});
