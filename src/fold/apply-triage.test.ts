import type { SessionMessage } from 'claude-code';
import { expect, test } from 'claude-code/testing';

import { emptyLedger } from '../triage/empty-ledger';
import { fingerprint } from '../triage/fingerprint';
import type { Label, Ledger } from '../triage/types';
import { applyTriage } from './apply-triage';

const say = (role: SessionMessage['role'], text: string): SessionMessage => ({
  role,
  text,
  toolUses: [],
});

const call = (id: string, text = ''): SessionMessage => ({
  role: 'assistant',
  text,
  toolUses: [{ tool_use_id: id, tool: 'Bash', input: { command: `run ${id}` }, text: `out ${id}` }],
});

const result = (id: string, text = ''): SessionMessage => ({
  role: 'user',
  text,
  toolUses: [],
  toolResults: [{ tool_use_id: id, text: `out ${id}`, isError: false }],
});

const tail = ['a', 'b', 'c', 'd', 'e', 'f'].map((text, index) =>
  say(index % 2 ? 'assistant' : 'user', text),
);

const ledgerOf = (entries: [SessionMessage, Label][]): Ledger => ({
  ...emptyLedger(),
  labels: Object.fromEntries(entries.map(([message, label]) => [fingerprint(message), label])),
  episodes: {
    'ep-1': { title: 'Fix auth test', status: 'resolved', outcome: 'expiry uses <' },
    'ep-2': { title: 'Refactor store', status: 'open' },
  },
});

const options = { preserveRecentMessages: 6 };

const at = (hours: number, minutes: number) => new Date(2026, 10, 19, hours, minutes).getTime();

const orphans = (messages: readonly SessionMessage[]) => {
  const calls = new Set(messages.flatMap((m) => m.toolUses.map((use) => use.tool_use_id)));
  const results = new Set(messages.flatMap((m) => (m.toolResults ?? []).map((r) => r.tool_use_id)));

  return {
    results: [...results].filter((id) => !calls.has(id)),
    calls: [...calls].filter((id) => !results.has(id)),
  };
};

test('applyTriage never touches the first and newest messages, whatever their label', () => {
  const first = say('user', 'hi');
  const messages = [first, ...tail];
  const ledger = ledgerOf([first, ...tail].map((message) => [message, 'noise']));
  const applied = applyTriage(messages, ledger, options);

  expect(applied.messages).toHaveLength(messages.length);
  applied.messages.forEach((message, index) => expect(message).toBe(messages[index]));
  expect(applied.archives).toEqual({});
});

test('applyTriage drops noise into the noise archive and keeps unlabeled messages', () => {
  const noise = say('assistant', 'Let me look around.');
  const unlabeled = say('user', 'Only touch src/auth.ts.');
  const messages = [say('user', 'Fix it.'), noise, unlabeled, ...tail];
  const applied = applyTriage(messages, ledgerOf([[noise, 'noise']]), options);

  expect(applied.messages).toEqual([messages[0], unlabeled, ...tail]);
  expect(applied.messages[1]).toBe(unlabeled);
  expect(applied.droppedNoise).toBe(1);
  expect(applied.archives).toEqual({ noise: '[assistant]\nLet me look around.\n' });
});

test('applyTriage puts a condensed message in place as its gist and archives the original', () => {
  const vent = say(
    'user',
    'You answered without reading the file again! Read it first from now on.',
  );
  const pinnedVent = tail[4]!;
  const messages = [say('user', 'Fix it.'), vent, say('assistant', 'Sorry.'), ...tail];
  const gist = {
    gist: '(frustrated) answered without reading the file; always read the file first',
  };

  const ledger = {
    ...ledgerOf([
      [vent, gist],
      [pinnedVent, gist],
    ]),
    seenAt: { [fingerprint(vent)]: at(14, 3) },
  };

  const applied = applyTriage(messages, ledger, options);
  const id = `c-${fingerprint(vent).slice(0, 8)}`;
  const line = `[condensed 11-19 14:03] (frustrated) answered without reading the file; always read the file first (original: recall ${id})`;

  expect(applied.messages).toEqual([
    messages[0],
    { role: 'user', text: line, toolUses: [] },
    messages[2],
    ...tail,
  ]);
  expect(applied.condensed).toBe(1);
  expect(applied.archives).toEqual({
    condensed: `=== ${id} ===\n${line}\n[user]\n${vent.text}\n`,
  });

  const again = applyTriage(applied.messages, ledger, options);

  expect(again.messages).toEqual(applied.messages);
  expect(again.archives).toEqual({});
});

test('applyTriage keeps a condensed message with a pasted image word for word', () => {
  const pasted = say('user', 'This screenshot [Image #1] shows the bug again, it is broken!!');
  const messages = [say('user', 'Fix it.'), pasted, ...tail];
  const applied = applyTriage(
    messages,
    ledgerOf([[pasted, { gist: 'screenshot shows the bug is still there' }]]),
    options,
  );

  expect(applied.messages).toEqual(messages);
  expect(applied.condensed).toBe(0);
  expect(applied.archives).toEqual({});
});

test('applyTriage folds a resolved episode into one line before the next user prompt', () => {
  const opening = call('t1', 'Running the tests.');
  const closing = say('assistant', 'Fixed: expiry used <=.');
  const open = say('assistant', 'Starting the store refactor.');

  const messages = [say('user', 'Fix it.'), opening, result('t1'), closing, open, ...tail];

  const ledger = ledgerOf([
    [opening, { episode: 'ep-1' }],
    [closing, { episode: 'ep-1' }],
    [open, { episode: 'ep-2' }],
  ]);

  const applied = applyTriage(messages, ledger, options);

  expect(applied.messages.map((message) => message.text)).toEqual([
    'Fix it.',
    'Starting the store refactor.',
    '[ep-1 resolved] Fix auth test → expiry uses < (original: recall ep-1)',
    ...tail.map((message) => message.text),
  ]);

  expect(applied.messages[1]).toBe(open);
  expect(applied.folded).toBe(1);

  expect(applied.archives['ep-1']).toBe(
    [
      '[assistant]\nRunning the tests.\n→ Bash t1 {"command":"run t1"}',
      '← t1\nout t1',
      '[assistant]\nFixed: expiry used <=.',
    ].join('\n\n') + '\n',
  );
});

test('applyTriage puts a fold line before the next user prompt, never inside one assistant message', () => {
  const thinking = say('assistant', 'Reading both files.');
  const folded = call('t1');
  const keptRead = call('t2');
  const results: SessionMessage = {
    role: 'user',
    text: '',
    toolUses: [],
    toolResults: [...result('t1').toolResults!, ...result('t2').toolResults!],
  };
  const prompt = say('user', 'Now fix it.');
  const messages = [say('user', 'Fix it.'), thinking, folded, keptRead, results, prompt, ...tail];
  const applied = applyTriage(messages, ledgerOf([[folded, { episode: 'ep-1' }]]), options);

  expect(applied.messages).toEqual([
    messages[0],
    thinking,
    keptRead,
    { role: 'user', text: '', toolUses: [], toolResults: result('t2').toolResults },
    {
      role: 'assistant',
      text: '[ep-1 resolved] Fix auth test → expiry uses < (original: recall ep-1)',
      toolUses: [],
    },
    prompt,
    ...tail,
  ]);
});

test('applyTriage drops the result of a dropped call and keeps the result of a kept one', () => {
  const dropped = call('t1');
  const keptCall = call('t2');
  const noisyResult = result('t2', 'ok go on');

  const messages = [say('user', 'Fix it.'), dropped, result('t1'), keptCall, noisyResult, ...tail];

  const ledger = ledgerOf([
    [dropped, { episode: 'ep-1' }],
    [noisyResult, { episode: 'ep-1' }],
  ]);

  const applied = applyTriage(messages, ledger, options);

  expect(orphans(applied.messages)).toEqual({ results: [], calls: [] });
  expect(applied.messages[1]).toBe(keptCall);

  expect(applied.messages[2]).toEqual({
    role: 'user',
    text: '',
    toolUses: [],
    toolResults: noisyResult.toolResults,
  });

  expect(applied.archives['ep-1']).toContain('[user]\nok go on\n');
});

test('applyTriage keeps a user message an old ledger labeled noise', () => {
  const approval = say('user', 'ok');
  const messages = [say('assistant', 'Push now?'), approval, ...tail];
  const applied = applyTriage(messages, ledgerOf([[approval, 'noise']]), options);

  expect(applied.messages).toContain(approval);
  expect(applied.droppedNoise).toBe(0);
});

test('applyTriage keeps a whole episode when any of its messages is pinned', () => {
  const firstRead = call('t1', 'Reading src/auth.ts.');
  const secondRead = call('t2', 'Reading it again.');
  const messages = [
    say('user', 'Fix it.'),
    firstRead,
    result('t1'),
    say('user', 'Look again.'),
    secondRead,
    result('t2'),
    ...tail.slice(2),
  ];
  const ledger = ledgerOf([
    [firstRead, { episode: 'ep-1' }],
    [secondRead, { episode: 'ep-1' }],
  ]);
  const applied = applyTriage(messages, ledger, options);

  expect(applied.messages).toEqual(messages);
  expect(applied.folded).toBe(0);
  expect(applied.archives).toEqual({});
});

test('applyTriage keeps a call whose result is pinned', () => {
  const pinnedCall = call('t1');
  const messages = [say('user', 'Fix it.'), pinnedCall, result('t1'), ...tail.slice(1)];
  const applied = applyTriage(messages, ledgerOf([[pinnedCall, 'noise']]), options);

  expect(applied.messages).toEqual(messages);
  expect(orphans(applied.messages)).toEqual({ results: [], calls: [] });
});

test('applyTriage leaves its fold line as it stands on the next compaction', () => {
  const opening = call('t1', 'Running the tests.');
  const later = say('assistant', 'Something noisy.');
  const messages = [say('user', 'Fix it.'), opening, result('t1'), later, ...tail];

  const ledger = ledgerOf([
    [opening, { episode: 'ep-1' }],
    [later, 'noise'],
  ]);

  const once = applyTriage(messages, ledger, options);
  const twice = applyTriage([...once.messages, ...tail], ledger, options);

  expect(twice.messages[1]).toBe(once.messages[1]);
  expect(twice.messages).toEqual([...once.messages, ...tail]);
  expect(twice.folded).toBe(0);
  expect(twice.archives).toEqual({});
});

test('applyTriage stamps fold lines and never repeats an old-format fold line', () => {
  const standing = say(
    'assistant',
    '[ep-1 resolved] Fix auth test → expiry uses < (original: recall ep-1)',
  );
  const late = say('assistant', 'Auth test passes now.');
  const refactor = say('assistant', 'Store split in two.');
  const messages = [say('user', 'Fix it.'), standing, late, refactor, ...tail];
  const base = ledgerOf([
    [late, { episode: 'ep-1' }],
    [refactor, { episode: 'ep-2' }],
  ]);

  const ledger: Ledger = {
    ...base,
    episodes: {
      ...base.episodes,
      'ep-2': {
        title: 'Refactor store',
        status: 'resolved',
        outcome: 'two files',
        resolvedAt: at(14, 20),
      },
    },
  };

  const applied = applyTriage(messages, ledger, options);

  expect(applied.messages.map((message) => message.text)).toEqual([
    'Fix it.',
    standing.text,
    '[ep-2 resolved 11-19 14:20] Refactor store → two files (original: recall ep-2)',
    ...tail.map((message) => message.text),
  ]);
});
