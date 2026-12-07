import { expect, test } from 'claude-code/testing';

import { renderEntry } from './render-entry';

const at = new Date(2026, 10, 19, 14, 3).getTime();

test('renderEntry leads with the short id and indents tool calls', () => {
  const rendered = renderEntry(
    {
      id: 'm4',
      fingerprint: 'f',
      message: {
        role: 'assistant',
        text: 'Checking   the\nconfig.',
        toolUses: [{ tool_use_id: 't1', tool: 'Read', input: { file_path: 'a.json' }, text: '{}' }],
      },
    },
    at,
  );

  expect(rendered).toBe(
    '[m4 11-19 14:03] assistant: Checking the config.\n  Read file_path=a.json → ok 2ch\n    {}',
  );
});

test('renderEntry leaves no trailing space for a tool-only message', () => {
  const rendered = renderEntry(
    {
      id: 'm5',
      fingerprint: 'f',
      message: {
        role: 'assistant',
        text: '',
        toolUses: [{ tool_use_id: 't1', tool: 'Glob', input: {} }],
      },
    },
    at,
  );

  expect(rendered).toBe('[m5 11-19 14:03] assistant:\n  Glob → pending');
});
