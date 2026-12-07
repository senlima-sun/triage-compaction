import { expect, test } from 'claude-code/testing';

import { emptyLedger } from './empty-ledger';
import { mergeReply } from './merge-reply';
import { parseReply } from './parse-reply';
import type { Ledger, TriageEntry } from './types';

const entry = (
  index: number,
  role: TriageEntry['message']['role'] = 'user',
  text = `message ${index}`,
): TriageEntry => ({
  id: `m${index}`,
  fingerprint: `f${index}`,
  message: { role, text, toolUses: [] },
});

const batch: TriageEntry[] = [entry(0), entry(1, 'assistant'), entry(2), entry(3), entry(4)];

const none = new Set<string>();

const ledger: Ledger = {
  ...emptyLedger(),
  episodes: {
    'ep-1': { title: 'Old lookup', status: 'resolved', outcome: 'answer was 42' },
    'ep-2': { title: 'Debug auth test', status: 'open' },
  },
  triaged: ['f9'],
};

test('mergeReply numbers new episodes and shares one id per slug within a batch', () => {
  const merged = mergeReply(
    ledger,
    batch,
    {
      labels: { m0: 'keep', m1: 'noise', m2: 'ep:new:grep', m3: 'ep:new:grep', m4: 'ep:ep-2' },
      episodes: [
        {
          id: 'ep:new:grep',
          title: 'Find the config loader',
          status: 'resolved',
          outcome: 'src/config.ts',
        },
      ],
    },
    123,
    123,
    none,
  );

  expect(merged.ledger.labels).toEqual({
    f0: 'keep',
    f1: 'noise',
    f2: { episode: 'ep-3' },
    f3: { episode: 'ep-3' },
    f4: { episode: 'ep-2' },
  });
  expect(merged.ledger.episodes['ep-3']).toEqual({
    title: 'Find the config loader',
    status: 'resolved',
    outcome: 'src/config.ts',
    openedAt: 123,
    resolvedAt: 123,
  });
  expect(merged.ledger.triaged).toEqual(['f9', 'f0', 'f1', 'f2', 'f3', 'f4']);
  expect(merged.ledger.updatedAt).toBe(123);
  expect(merged.tally).toEqual({ noise: 1, keep: 1, episode: 3, resolved: 1 });
});

test('mergeReply never rewrites a resolved episode and keeps its late messages', () => {
  const merged = mergeReply(
    ledger,
    batch.slice(0, 2),
    {
      labels: { m0: 'ep:ep-1', m1: 'unknown' },
      episodes: [
        { id: 'ep-1', title: 'Renamed', status: 'open', outcome: 'rewritten' },
        {
          id: 'ep:ep-2',
          title: 'Renamed too',
          status: 'resolved',
          outcome: 'jwt clock skew; fixed in src/auth.ts',
        },
      ],
    },
    5,
    5,
    none,
  );

  expect(merged.ledger.labels).toEqual({});
  expect(merged.ledger.episodes['ep-1']).toEqual(ledger.episodes['ep-1']);
  expect(merged.ledger.episodes['ep-2']).toEqual({
    title: 'Debug auth test',
    status: 'resolved',
    outcome: 'jwt clock skew; fixed in src/auth.ts',
    resolvedAt: 5,
  });
  expect(merged.ledger.triaged).toEqual(['f9', 'f0', 'f1']);
  expect(merged.tally).toEqual({ noise: 0, keep: 2, episode: 0, resolved: 1 });
});

test('mergeReply leaves the ledger it was given untouched', () => {
  const before = JSON.stringify(ledger);

  mergeReply(ledger, batch, { labels: { m0: 'ep:new:x' }, episodes: [] }, 1, 1, none);

  expect(JSON.stringify(ledger)).toBe(before);
});

test('parseReply and mergeReply keep the goal, keep a missing focus and clear an empty one', () => {
  const first = parseReply(
    '{"labels":{"m0":"keep"},"session":{"goal":"Ship the auth fix","focus":"  read src/auth.ts "}}',
  );
  const malformed = parseReply('{"labels":{"m1":"keep"},"session":{"goal":7}}');
  const cleared = parseReply('{"labels":{"m2":"keep"},"session":{"goal":"","focus":"  "}}');

  expect(first?.session).toEqual({ goal: 'Ship the auth fix', focus: 'read src/auth.ts' });
  expect(malformed).toEqual({ labels: { m1: 'keep' }, episodes: [] });
  expect(cleared?.session).toEqual({ focus: '' });

  const once = mergeReply(ledger, batch.slice(0, 1), first!, 1, 1, none).ledger;
  const twice = mergeReply(once, batch.slice(1, 2), malformed!, 2, 2, none).ledger;
  const thrice = mergeReply(twice, batch.slice(2, 3), cleared!, 3, 3, none).ledger;

  expect([twice.goal, twice.focus, twice.focusSince]).toEqual([
    'Ship the auth fix',
    'read src/auth.ts',
    1,
  ]);
  expect([thrice.goal, thrice.focus, thrice.focusSince]).toEqual([
    'Ship the auth fix',
    undefined,
    undefined,
  ]);
});

test('mergeReply stamps when messages were seen, episodes opened and resolved, and focus set', () => {
  const stamped = { ...ledger, seenAt: { f0: 7 }, focus: 'read src/auth.ts', focusSince: 7 };

  const first = mergeReply(
    stamped,
    batch.slice(0, 2),
    {
      labels: { m0: 'keep', m1: 'ep:new:grep' },
      episodes: [{ id: 'ep-2', status: 'resolved', outcome: 'fixed' }],
      session: { focus: 'read src/auth.ts' },
    },
    9,
    10,
    none,
  ).ledger;

  expect(first.seenAt).toEqual({ f0: 7, f1: 9 });
  expect(first.episodes['ep-2']).toEqual({
    title: 'Debug auth test',
    status: 'resolved',
    outcome: 'fixed',
    resolvedAt: 10,
  });
  expect(first.episodes['ep-3']).toEqual({ title: 'grep', status: 'open', openedAt: 9 });
  expect(first.focusSince).toBe(7);

  const second = mergeReply(
    first,
    batch.slice(2, 3),
    {
      labels: { m2: 'ep:ep-3' },
      episodes: [{ id: 'ep-3', status: 'resolved' }],
      session: { focus: 'grep the config' },
    },
    19,
    20,
    none,
  ).ledger;

  expect(second.episodes['ep-3']).toEqual({
    title: 'grep',
    status: 'resolved',
    openedAt: 9,
    resolvedAt: 20,
  });
  expect(second.episodes['ep-2']?.resolvedAt).toBe(10);
  expect(second.focusSince).toBe(20);
});

test('mergeReply keeps user noise and takes a gist only for a long text-only message', () => {
  const vent = `You answered without reading the file again! ${'This is really frustrating. '.repeat(10)}Always read the file first.`;
  const reading = entry(4, 'assistant', 'x'.repeat(200));
  const tooling = {
    ...reading,
    message: { ...reading.message, toolUses: [{ tool_use_id: 't1', tool: 'Read', input: {} }] },
  };

  const merged = mergeReply(
    ledger,
    [entry(0), entry(1, 'user', vent), entry(2, 'user', 'stop'), entry(3, 'assistant'), tooling],
    parseReply(
      '{"labels":{"m0":"noise","m1":"condense","m2":"condense","m3":"noise","m4":"condense"},"gists":{"m1":"(frustrated) answered without reading the file; always read the file first","m2":"the user says stop","m4":"read"}}',
    )!,
    1,
    1,
    none,
  );

  expect(merged.ledger.labels).toEqual({
    f0: 'keep',
    f1: { gist: '(frustrated) answered without reading the file; always read the file first' },
    f2: 'keep',
    f3: 'noise',
    f4: 'keep',
  });
  expect(merged.tally).toEqual({ noise: 1, keep: 4, episode: 0, resolved: 0 });
});
