import type { SessionMessage } from 'claude-code';
import { expect, test } from 'claude-code/testing';

import { fingerprint } from './fingerprint';

const say = (role: SessionMessage['role'], text: string, ids: string[] = []): SessionMessage => ({
  role,
  text,
  toolUses: ids.map((id) => ({ tool_use_id: id, tool: 'Read', input: {} })),
});

test('fingerprint is stable across calls and ignores tool outcomes', () => {
  const pending = say('assistant', 'Reading.', ['t1']);
  const answered = { ...pending, toolUses: [{ ...pending.toolUses[0]!, text: 'body' }] };

  expect(fingerprint(pending)).toBe(fingerprint(say('assistant', 'Reading.', ['t1'])));
  expect(fingerprint(answered)).toBe(fingerprint(pending));
});

test('fingerprint separates role, text and tool_use ids', () => {
  const base = fingerprint(say('user', 'go ahead'));

  expect(fingerprint(say('assistant', 'go ahead'))).not.toBe(base);
  expect(fingerprint(say('user', 'go ahead.'))).not.toBe(base);
  expect(fingerprint(say('assistant', '', ['t1']))).not.toBe(
    fingerprint(say('assistant', '', ['t2'])),
  );
});
