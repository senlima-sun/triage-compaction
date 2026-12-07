import type { SessionContextBreakdown, SessionContextUsage } from 'claude-code';
import { expect, test } from 'claude-code/testing';

import { fingerprint } from '../triage/fingerprint';

const context: SessionContextUsage = { tokens: 84_000, window: 200_000, percent: 42 };

const breakdown = {
  apiUsage: {
    input_tokens: 1_000,
    output_tokens: 10,
    cache_read_input_tokens: 80_000,
    cache_creation_input_tokens: 3_000,
  },
  categories: [
    {
      name: 'System prompt',
      tokens: 4_000,
      color: 'promptBorder',
      isDeferred: false,
      kind: 'used',
    },
    { name: 'Messages', tokens: 80_000, color: 'permission', isDeferred: false, kind: 'used' },
    { name: 'Free space', tokens: 116_000, color: 'inactive', isDeferred: false, kind: 'free' },
  ],
} as unknown as SessionContextBreakdown;

const ledger = {
  labels: {
    [fingerprint({ role: 'user', text: 'a', toolUses: [] })]: 'keep',
    [fingerprint({ role: 'user', text: 'b', toolUses: [] })]: 'noise',
    [fingerprint({ role: 'user', text: 'c', toolUses: [] })]: 'noise',
    [fingerprint({ role: 'user', text: 'd', toolUses: [] })]: { episode: 'ep-1' },
  },
  episodes: {
    'ep-1': {
      title: 'Fix auth test',
      status: 'resolved',
      outcome: 'expiry <= to <',
      resolvedAt: 1,
    },
    'ep-2': { title: 'Find the flaky test', status: 'open', openedAt: 2 },
  },
  triaged: [],
  updatedAt: 1,
};

test('the band above the prompt draws the ledger and opens the episodes and the breakdown', async ($, on) => {
  on('session.start', (_, e) => ({ cwd: e.cwd }));
  on('tool.register', (_, e) => ({ value: { tool: `mcp__triage-compaction__${e.name}` } }));
  on('command.register', (_, e) => ({ value: { command: e.name } }));
  on('session.measure', (_, e) => ({ changed: e.changed }));
  on('session.id', () => ({ value: 'session-1' }));
  on('store.get', (_, e) => ({ value: e.key === 'ledger:session-1' ? ledger : undefined }));
  on('session.usage', (_, e) => ({
    value: {
      startedAt: 0,
      context: e.breakdown ? { ...context, breakdown } : context,
      rateLimits: [],
    },
  }));

  await $.session.start({ cwd: '/work', surface: null, isInteractive: true });
  await $.session.measure({ context, rateLimits: [], changed: ['context'] });

  const ui = await $.ui.mount({
    plugin: 'triage-compaction',
    surface: 'terminal',
    component: 'AbovePrompt',
    props: {
      hasSurvey: false,
      isCollapsed: false,
      isWorking: false,
      maxRows: 4,
      bodyColumns: 100,
      scroll: { offset: 0, bodyRows: 4 },
      view: {},
    },
  });

  const texts = (await ui.findAll({ type: 'Text' })).map((element) => element.text);

  expect(texts).toContain('   ctx 42% · cache 95%');
  expect(texts).not.toContain('┃');
  expect(texts).toContain('keep 1');
  expect(texts).toContain(' · noise 2');
  expect(texts).toContain('episode 1');
  expect(texts).toContain(' (1 open)');
  expect(texts).not.toContain('Fix auth test → expiry <= to <');
  expect(texts).not.toContain('Messages              ');

  await ui.press({ key: 'episodes' });

  const episodes = (await ui.findAll({ type: 'Text' })).map((element) => element.text);

  expect(episodes.indexOf('Find the flaky test')).toBeLessThan(
    episodes.indexOf('Fix auth test → expiry <= to <'),
  );
  expect(episodes).toContain('ep-1   ');

  await ui.press({ key: 'breakdown' });

  const expanded = (await ui.findAll({ type: 'Text' })).map((element) => element.text);

  expect(expanded).toContain('Messages              ');
  expect(expanded).toContain(' 80.0k   40%');
  expect(expanded).toContain('Free                  ');
});
