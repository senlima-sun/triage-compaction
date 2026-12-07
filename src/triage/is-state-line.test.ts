import type { SessionMessage } from 'claude-code';
import { expect, test } from 'claude-code/testing';

import { isStateLine } from './is-state-line';

const say = (text: string): SessionMessage => ({ role: 'assistant', text, toolUses: [] });

test('isStateLine matches only real state lines', () => {
  expect(
    [
      '[session state 11-01 09:00] Goal: old',
      '[session state] Focus now: older',
      '[session state] Focus now (since 11-01 08:00): oldest',
      '[session state] is what I call the line above.',
      '[session state] Focus nowadays is on tests.',
    ].map((text) => isStateLine(say(text))),
  ).toEqual([true, true, true, false, false]);
});
