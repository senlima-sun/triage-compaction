import type { SessionMessage } from 'claude-code';
import { expect, test } from 'claude-code/testing';

import { emptyLedger } from '../triage/empty-ledger';
import { withStateLine } from './with-state-line';

const say = (role: SessionMessage['role'], text: string): SessionMessage => ({
  role,
  text,
  toolUses: [],
});

const call = (id: string): SessionMessage => ({
  role: 'assistant',
  text: '',
  toolUses: [{ tool_use_id: id, tool: 'Bash', input: { command: `run ${id}` }, text: `out ${id}` }],
});

const result = (id: string): SessionMessage => ({
  role: 'user',
  text: '',
  toolUses: [],
  toolResults: [{ tool_use_id: id, text: `out ${id}`, isError: false }],
});

const tail = ['a', 'b', 'c', 'd', 'e', 'f'].map((text, index) =>
  say(index % 2 ? 'assistant' : 'user', text),
);

const at = (hours: number, minutes: number) => new Date(2026, 10, 19, hours, minutes).getTime();

const now = at(15, 2);

test('withStateLine puts one state line before the pinned tail', () => {
  const messages = [
    say('user', 'Fix it.'),
    say('assistant', 'On it.'),
    say('user', 'Keep going.'),
    ...tail,
  ];
  const ledger = {
    ...emptyLedger(),
    goal: 'Ship the auth fix',
    focus: 'read src/auth.ts',
    focusSince: at(14, 50),
  };

  expect(withStateLine(messages, ledger, 6, now).map((message) => message.text)).toEqual([
    'Fix it.',
    'On it.',
    'Keep going.',
    '[session state 11-19 15:02] Goal: Ship the auth fix | Focus now (since 11-19 14:50): read src/auth.ts',
    ...tail.map((message) => message.text),
  ]);
  expect(withStateLine(messages, emptyLedger(), 6, now)).toEqual(messages);
});

test('withStateLine puts the state line before a user prompt, never inside a tool call', () => {
  const thinking = say('assistant', 'Thinking it over.');
  const pinnedCall = call('t1');
  const rest = tail.slice(2);
  const messages = [say('user', 'Fix it.'), thinking, pinnedCall, result('t1'), ...rest];
  const installed = withStateLine(
    messages,
    { ...emptyLedger(), goal: 'Ship the auth fix' },
    6,
    now,
  );

  expect(installed.map((message) => message.text)).toEqual([
    'Fix it.',
    'Thinking it over.',
    '',
    '',
    '[session state 11-19 15:02] Goal: Ship the auth fix',
    ...rest.map((message) => message.text),
  ]);
  expect(installed[2]).toBe(pinnedCall);
});
