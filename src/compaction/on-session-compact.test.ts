import type { On, SessionMessage } from 'claude-code';
import { expect, mock, test } from 'claude-code/testing';

import { percent } from '../report/percent';
import { fingerprint } from '../triage/fingerprint';
import { totalReduction } from './total-reduction';

const bulk = 'export const a = 1;\n'.repeat(60);

const call = (id: string): SessionMessage => ({
  role: 'assistant',
  text: '',
  toolUses: [{ tool_use_id: id, tool: 'Read', input: { file_path: `src/${id}.ts` }, text: bulk }],
});

const result = (id: string): SessionMessage => ({
  role: 'user',
  text: '',
  toolUses: [],
  toolResults: [{ tool_use_id: id, text: bulk, isError: false }],
});

const say = (role: SessionMessage['role'], text: string): SessionMessage => ({
  role,
  text,
  toolUses: [],
});

const tail = [
  say('assistant', 'Found it.'),
  say('user', 'go ahead'),
  say('assistant', 'Done.'),
  say('user', 'thanks'),
  say('assistant', 'Anything else?'),
  say('user', 'no'),
];

const transcript: SessionMessage[] = [
  say('user', 'Fix the failing test.'),
  ...['t1', 't2', 't3'].flatMap((id) => [call(id), result(id)]),
  ...tail,
];

const chatter = say('assistant', 'Let me look around first.');

const triaged: SessionMessage[] = [
  say('user', 'Fix the failing test.'),
  chatter,
  call('t1'),
  result('t1'),
  call('t2'),
  result('t2'),
  ...tail,
];

const ledger = {
  labels: {
    [fingerprint(chatter)]: 'noise',
    [fingerprint(call('t1'))]: { episode: 'ep-1' },
    [fingerprint(call('t2'))]: { episode: 'ep-1' },
  },
  episodes: {
    'ep-1': { title: 'Read the auth files', status: 'resolved', outcome: 'no bug there' },
  },
  triaged: [],
  updatedAt: 1,
};

const stage = (on: On, env: Record<string, string>, isWritable = true, stored: object = ledger) => {
  const logs: string[] = [];
  const shown: string[] = [];
  const writes = new Map<string, string>();
  const clock = mock.clock(on, { now: 1_000 });

  mock.env(on, env);
  mock.store(on, { 'ledger:session-1': stored });
  on('session.id', () => ({ value: 'session-1' }));
  on('settings.read', () => ({ value: {} }));
  on('ui.toast', () => ({ value: undefined }));
  on('session.compact', () => ({ skip: 'built-in summary' }));
  on('fs.exists', ($, e) => ({ value: writes.has(e.path) }));
  on('fs.read', ($, e) => ({ value: writes.get(e.path) ?? '' }));

  on('fs.write', ($, e) => {
    if (!isWritable) return { deny: 'disk full' };

    writes.set(e.path, e.text);

    return { value: undefined };
  });

  on('ui.log', ($, e) => {
    logs.push(e.text);
    if (e.to === 'transcript' && !e.text.startsWith('triage failed')) shown.push(e.text);

    return { value: undefined };
  });

  return { clock, logs, shown, writes };
};

test('session.compact drops stale tool calls through the vendored jev compact', async ($, on) => {
  const requests: { url: string; body: string }[] = [];
  const { logs, shown } = stage(on, { TYPESAFE_API_KEY: 'test-key' });

  on('http.fetch', (_, e) => {
    const body = typeof e.init?.body === 'string' ? e.init.body : '{}';
    const { questions } = JSON.parse(body) as { questions: Record<string, unknown> };

    const answers = Object.fromEntries(
      Object.keys(questions).map((key) => [key, { type: 'noul', noul: 0.1 }]),
    );

    requests.push({ url: e.url, body });

    return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify({ answers }) } };
  });

  const compacted = await $.session.compact({ trigger: 'manual', messages: transcript });

  expect(requests).toHaveLength(1);
  expect(requests[0]?.url).toBe('https://api.typesafe.ai/v1/systemone');
  expect(JSON.parse(requests[0]?.body ?? '{}').model).toBe('jev-latest');
  expect(compacted.skip).toBeUndefined();
  expect(compacted.messages?.length).toBe(7);
  expect(compacted.messages?.some((message) => message.toolUses.length > 0)).toBe(false);
  expect(logs.some((line) => line.startsWith('decisions: '))).toBe(true);
  expect(shown).toHaveLength(1);
  expect(shown[0]).toMatch(
    /^Compacted: \d+% smaller, 13 → 7 messages\. Removed \d+ old tool calls?\./,
  );
});

test('session.compact drops old state lines first and adds the new one after jev, so neither shifts the pinned tail', async ($, on) => {
  const { shown } = stage(on, { TYPESAFE_API_KEY: 'test-key' }, true, {
    ...ledger,
    labels: {},
    goal: 'Ship the auth fix',
  });

  on('http.fetch', (_, e) => {
    const body = typeof e.init?.body === 'string' ? e.init.body : '{}';
    const { questions } = JSON.parse(body) as { questions: Record<string, unknown> };
    const answers = Object.fromEntries(
      Object.keys(questions).map((key) => [key, { type: 'noul', noul: 0.1 }]),
    );

    return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify({ answers }) } };
  });

  const old = say('assistant', '[session state 11-18 10:00] Goal: an older goal');
  const messages = [
    say('user', 'Fix the failing test.'),
    call('t1'),
    result('t1'),
    call('t3'),
    result('t3'),
    tail[0]!,
    old,
    ...tail.slice(1, 5),
  ];
  const compacted = await $.session.compact({ trigger: 'manual', messages });
  const installed = compacted.messages ?? [];

  expect(installed.flatMap((message) => message.toolUses.map((use) => use.tool_use_id))).toEqual([
    't3',
  ]);
  expect(installed[4]?.text).toMatch(/^\[session state [^\]]+\] Goal: Ship the auth fix$/);
  expect(installed[5]?.text).toBe('go ahead');
  expect(installed).not.toContain(old);
  const figure = `Compacted: ${percent(totalReduction(messages, installed))} smaller,`;

  expect(shown[0]).toContain(figure);
});

test('session.compact leaves every call of an episode held by the pinned tail out of jev', async ($, on) => {
  const asked: string[] = [];

  stage(on, { TYPESAFE_API_KEY: 'test-key' }, true, {
    ...ledger,
    labels: {
      [fingerprint(call('r1'))]: { episode: 'ep-1' },
      [fingerprint(call('r2'))]: { episode: 'ep-1' },
    },
  });

  on('http.fetch', (_, e) => {
    const body = typeof e.init?.body === 'string' ? e.init.body : '{}';
    const { questions } = JSON.parse(body) as { questions: Record<string, unknown> };
    const answers = Object.fromEntries(
      Object.keys(questions).map((key) => [key, { type: 'noul', noul: 0.1 }]),
    );

    asked.push(...Object.keys(questions));

    return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify({ answers }) } };
  });

  const compacted = await $.session.compact({
    trigger: 'manual',
    messages: [
      say('user', 'Fix the failing test.'),
      call('x1'),
      result('x1'),
      call('r1'),
      result('r1'),
      say('user', 'Read it again.'),
      call('r2'),
      result('r2'),
      ...tail.slice(2),
    ],
  });
  const installed = compacted.messages ?? [];

  expect(installed.flatMap((message) => message.toolUses.map((use) => use.tool_use_id))).toEqual([
    'r1',
    'r2',
  ]);
  expect(asked).toEqual(['call_t1', 'result_t1']);
});

test('session.compact falls back to the built-in summary without a key', async ($, on) => {
  stage(on, {});

  const compacted = await $.session.compact({ trigger: 'manual', messages: transcript });

  expect(compacted.skip).toBe('built-in summary');
});

test('session.compact drops noise and folds a resolved episode before jev', async ($, on) => {
  const { shown, writes } = stage(on, { HOME: '/Users/me' });
  const compacted = await $.session.compact({ trigger: 'manual', messages: triaged });
  const dir = '/Users/me/.claude/plugins/data/triage-compaction/session-1';

  expect(compacted.messages?.map((message) => message.text)).toEqual([
    'Fix the failing test.',
    'Found it.',
    '[ep-1 resolved] Read the auth files → no bug there (original: recall ep-1)',
    ...tail.slice(1).map((message) => message.text),
  ]);

  expect([...writes.keys()].toSorted()).toEqual([`${dir}/ep-1.md`, `${dir}/noise-1000.md`]);
  expect(writes.get(`${dir}/noise-1000.md`)).toBe('[assistant]\nLet me look around first.\n');
  expect(writes.get(`${dir}/ep-1.md`)).toContain(bulk);

  expect(shown).toHaveLength(1);
  expect(shown[0]).toContain(
    '12 → 8 messages. Folded 1 finished episode, dropped 1 noise message.',
  );
  expect(shown[0]).toContain('Tool cleanup did not run: TYPESAFE_API_KEY is not configured.');
});

test('session.compact labels the pending messages before it folds them', async ($, on) => {
  const { logs } = stage(on, { HOME: '/Users/me' }, true, {
    labels: {},
    episodes: {},
    triaged: [],
    updatedAt: 1,
  });

  on('session.messages', () => ({ value: triaged }));
  on('model.complete', () => ({
    value: {
      isAnswered: true,
      text: JSON.stringify({ labels: { m1: 'noise' }, episodes: [] }),
      usage: {
        input_tokens: 1,
        output_tokens: 1,
        cache_read_input_tokens: 0,
        cache_creation_input_tokens: 0,
      },
    },
  }));

  await $.session.compact({ trigger: 'manual', messages: triaged });

  expect(logs.find((text) => text.includes('triage dropped'))).toContain('triage dropped 1 noise');
});

test('session.compact writes each compaction its own noise archive', async ($, on) => {
  const { clock, writes } = stage(on, { HOME: '/Users/me' });
  const dir = '/Users/me/.claude/plugins/data/triage-compaction/session-1';
  const later = say('assistant', 'Let me look around first.');

  await $.session.compact({ trigger: 'manual', messages: triaged });
  await clock.set(2_000);
  await $.session.compact({ trigger: 'manual', messages: [triaged[0]!, later, ...tail] });

  expect([...writes.keys()].toSorted()).toEqual([
    `${dir}/ep-1.md`,
    `${dir}/noise-1000.md`,
    `${dir}/noise-2000.md`,
  ]);

  expect(writes.get(`${dir}/noise-1000.md`)).toBe(writes.get(`${dir}/noise-2000.md`));
});

test('session.compact keeps the transcript whole when an archive write fails', async ($, on) => {
  const { logs } = stage(on, { HOME: '/Users/me' }, false);
  const compacted = await $.session.compact({ trigger: 'manual', messages: triaged });

  expect(compacted.skip).toBe('built-in summary');
  expect(logs.some((text) => text.includes('triage skipped') && text.includes('disk full'))).toBe(
    true,
  );
});

test('session.compact leaves a subagent transcript to jev alone', async ($, on) => {
  const { logs, writes } = stage(on, { HOME: '/Users/me' });

  const compacted = await $.session.compact({
    trigger: 'manual',
    agentId: 'agent-1',
    messages: triaged,
  });

  expect(compacted.skip).toBe('built-in summary');
  expect(writes.size).toBe(0);
  expect(logs.some((text) => text.includes('triage skipped for a subagent'))).toBe(true);
});

test('session.compact gives jev the goal and focus from the ledger', async ($, on) => {
  const goals: string[] = [];

  stage(on, { TYPESAFE_API_KEY: 'test-key' }, true, {
    ...ledger,
    goal: 'Ship the auth fix',
    focus: 'read src/auth.ts',
  });

  on('http.fetch', (_, e) => {
    const body = JSON.parse(typeof e.init?.body === 'string' ? e.init.body : '{}') as {
      questions: Record<string, unknown>;
      state: { goal: string };
    };
    const answers = Object.fromEntries(
      Object.keys(body.questions).map((key) => [key, { type: 'noul', noul: 0.9 }]),
    );

    goals.push(body.state.goal);

    return { value: { status: 200, ok: true, headers: {}, text: JSON.stringify({ answers }) } };
  });

  await $.session.compact({ trigger: 'manual', messages: transcript });

  expect(goals).toEqual(['Conversation goal: Ship the auth fix. Current focus: read src/auth.ts.']);
});

test('session.compact skips a precompute and leaves no archive or notice', async ($, on) => {
  const { logs, writes } = stage(on, { TYPESAFE_API_KEY: 'test-key', HOME: '/Users/me' });

  const compacted = await $.session.compact({ trigger: 'precompute', messages: triaged });

  expect(compacted.skip).toBeDefined();
  expect(compacted.messages).toBeUndefined();
  expect(writes.size).toBe(0);
  expect(logs).toEqual([]);
});
