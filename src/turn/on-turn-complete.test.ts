import type { ModelCompleteRequest, On, SessionMessage, TurnCompleteInput } from 'claude-code';
import { expect, mock, test } from 'claude-code/testing';

import { fingerprint } from '../triage/fingerprint';
import { formatTime } from '../triage/format-time';

const transcript: SessionMessage[] = [
  { role: 'user', text: 'Only touch src/auth.ts.', toolUses: [] },
  {
    role: 'assistant',
    text: '',
    toolUses: [
      { tool_use_id: 't1', tool: 'Bash', input: { command: 'npm test' }, text: 'FAIL auth' },
    ],
  },
  {
    role: 'user',
    text: '',
    toolUses: [],
    toolResults: [{ tool_use_id: 't1', text: 'FAIL auth', isError: false }],
  },
  { role: 'assistant', text: 'Fixed: expiry used <=.', toolUses: [] },
  { role: 'assistant', text: 'Let me check the other tests.', toolUses: [] },
];

const reply = [
  '```json',
  JSON.stringify({
    labels: { m0: 'keep', m1: 'ep:new:auth', m3: 'ep:new:auth', m4: 'noise' },
    episodes: [
      {
        id: 'ep:new:auth',
        title: 'Fix auth test',
        status: 'resolved',
        outcome: 'src/auth.ts expiry <= to <',
      },
    ],
  }),
  '```',
].join('\n');

const turn: TurnCompleteInput = {
  answer: 'Fixed.',
  durationMs: 10,
  isAborted: false,
  turnId: 'turn-1',
  reason: 'answer',
};

const usage = {
  input_tokens: 1,
  output_tokens: 1,
  cache_read_input_tokens: 0,
  cache_creation_input_tokens: 0,
};

const expectedLedger = {
  labels: {
    [fingerprint(transcript[0]!)]: 'keep',
    [fingerprint(transcript[1]!)]: { episode: 'ep-1' },
    [fingerprint(transcript[3]!)]: { episode: 'ep-1' },
    [fingerprint(transcript[4]!)]: 'noise',
  },
  seenAt: Object.fromEntries([0, 1, 3, 4].map((index) => [fingerprint(transcript[index]!), 5000])),
  episodes: {
    'ep-1': {
      title: 'Fix auth test',
      status: 'resolved',
      outcome: 'src/auth.ts expiry <= to <',
      openedAt: 5000,
      resolvedAt: 5000,
    },
  },
  triaged: [0, 1, 3, 4].map((index) => fingerprint(transcript[index]!)),
  updatedAt: 5000,
};

const stage = (
  on: On,
  percent: number,
  answer: string = reply,
  replyAfterMs = 0,
  messages: SessionMessage[] = transcript,
  archived: string[] = [],
) => {
  const requests: ModelCompleteRequest[] = [];
  const logs: string[] = [];
  const clock = mock.clock(on, { now: 5000 });
  const store = new Map<string, unknown>([
    ['ledger:old', { labels: {}, episodes: {}, triaged: [], updatedAt: 1 }],
  ]);

  on('store.get', ($, e) => ({ value: store.get(e.key) }));
  on('store.keys', () => ({ value: [...store.keys()] }));

  on('store.set', ($, e) => {
    store.set(e.key, e.value);

    return { value: undefined };
  });

  on('store.delete', ($, e) => {
    store.delete(e.key);

    return { value: undefined };
  });

  mock.env(on, { HOME: '/Users/me' });
  on('fs.exists', () => ({ value: archived.length > 0 }));
  on('fs.list', () => ({
    value: archived.map((name) => ({
      name,
      kind: 'file' as const,
      size: 1,
      mtimeMs: 0,
      isLink: false,
    })),
  }));
  on('turn.complete', ($, e) => ({ text: e.answer }));
  on('settings.read', () => ({ value: {} }));
  on('ui.toast', () => ({ value: undefined }));
  on('session.id', () => ({ value: 'session-1' }));
  on('session.messages', () => ({ value: messages }));
  on('session.usage', () => ({
    value: { startedAt: 0, context: { window: 200_000, percent }, rateLimits: [] },
  }));

  on('ui.log', ($, e) => {
    logs.push(e.text);

    return { value: undefined };
  });

  on('model.complete', async ($, e) => {
    requests.push(e);
    if (replyAfterMs > 0) await clock.sleep(replyAfterMs);

    return { value: { isAnswered: true, text: answer, usage } };
  });

  return { clock, requests, logs, store };
};

test('turn.complete labels the new messages into the session ledger', async ($, on) => {
  const { clock, requests, logs, store } = stage(on, 30);

  await $.turn.complete(turn);
  await clock.settle();

  expect(requests).toHaveLength(1);
  expect(requests[0]?.model).toBe('sonnet');
  expect(requests[0]?.maxTokens).toBe(8000);
  expect(requests[0]?.effort).toBe('medium');
  expect(requests[0]?.prompt).toContain(
    `[m1 ${formatTime(5000)}] assistant:\n  Bash command=npm test → ok 9ch`,
  );
  expect(store.get('ledger:session-1')).toEqual(expectedLedger);
  expect(store.has('ledger:old')).toBe(true);
  expect(logs).toContain('triage: labeled 1 noise, 1 keep, 2 episode; 1 episode(s) resolved');
});

test('turn.complete numbers a new episode past the fold lines and archives of an evicted ledger', async ($, on) => {
  const folded: SessionMessage = {
    role: 'assistant',
    text: '[ep-1 resolved 11-18 10:00] Old lookup → 42 (original: recall ep-1)',
    toolUses: [],
  };
  const { clock, store } = stage(
    on,
    30,
    reply,
    0,
    [...transcript, folded],
    ['ep-2.md', 'noise-9.md'],
  );

  await $.turn.complete(turn);
  await clock.settle();

  const ledger = store.get('ledger:session-1') as typeof expectedLedger;

  expect(Object.keys(ledger.episodes)).toEqual(['ep-3']);
  expect(ledger.labels[fingerprint(transcript[1]!)]).toEqual({ episode: 'ep-3' });
});

test('turn.complete hands a due compaction to session.compact, which labels and waits', async ($, on) => {
  const { clock, requests } = stage(on, 70);
  const compactedAt: number[] = [];

  on('session.compact', () => {
    compactedAt.push(clock.now());

    return { skip: 'test' };
  });

  await $.turn.complete(turn);

  expect(compactedAt).toEqual([5000]);
  expect(requests).toHaveLength(0);
});

test('turn.complete leaves a subagent turn out of the ledger', async ($, on) => {
  const { clock, requests, store } = stage(on, 30);

  await $.turn.complete({ ...turn, agentId: 'agent-1' });
  await clock.settle();

  expect(requests).toHaveLength(0);
  expect(store.has('ledger:session-1')).toBe(false);
});

test('turn.complete leaves a session far from compaction unlabeled', async ($, on) => {
  const { clock, requests, store } = stage(on, 10);

  await $.turn.complete(turn);
  await clock.settle();

  expect(requests).toHaveLength(0);
  expect(store.has('ledger:session-1')).toBe(false);
});

test('turn.complete waits for more than one short chat turn', async ($, on) => {
  const { clock, requests } = stage(on, 30, reply, 0, transcript.slice(3));

  await $.turn.complete(turn);
  await clock.settle();

  expect(requests).toHaveLength(0);
});

test('turn.complete halves a batch whose reply labels nothing, then keeps the rest as is', async ($, on) => {
  const { clock, logs, requests, store } = stage(on, 30, '{"labels":{}}');

  await $.turn.complete(turn);
  await clock.settle();

  const sizes = requests.map((request) => String(request.prompt).match(/^\[m\d+ /gm)?.length);
  const ledger = store.get('ledger:session-1') as typeof expectedLedger;

  expect(sizes).toEqual([4, 2, 1, 1, 2, 1, 1]);
  expect(ledger.labels).toEqual({});
  expect(ledger.triaged).toHaveLength(4);
  expect(logs).toContain('triage kept 1 message(s) as they are (unparseable reply)');
});
