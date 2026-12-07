import type { ToolSpec } from 'claude-code';
import { expect, test } from 'claude-code/testing';

test('session.start registers the recall tool before the first prompt', async ($, on) => {
  const registered: ToolSpec[] = [];

  on('session.start', (_, e) => ({ cwd: e.cwd }));

  on('tool.register', (_, e) => {
    registered.push(e);

    return { value: { tool: `mcp__triage-compaction__${e.name}` } };
  });

  await $.session.start({ cwd: '/work', surface: null, isInteractive: false });

  expect(registered.map((tool) => tool.name)).toEqual(['recall']);
  expect(registered[0]?.description).toContain('[ep-4 resolved]');
  expect(registered[0]?.inputSchema).toMatchObject({ required: ['episode'] });
});
