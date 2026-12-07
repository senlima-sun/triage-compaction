import { expect, test } from 'claude-code/testing';

import { TRIAGE_MIN_CHARS } from './constants';
import { isTriageDue } from './is-triage-due';
import type { TriageEntry } from './types';

const entry = (id: string, text = 'ok'): TriageEntry => ({
  id,
  fingerprint: id,
  message: { role: 'user', text, toolUses: [] },
});

test('isTriageDue waits for a full call unless a compaction is near', () => {
  expect(isTriageDue([entry('m0'), entry('m1')], false)).toBe(false);
  expect(isTriageDue([entry('m0'), entry('m1')], true)).toBe(true);
  expect(
    isTriageDue(
      ['m0', 'm1', 'm2', 'm3'].map((id) => entry(id)),
      false,
    ),
  ).toBe(true);
  const long = 'x'.repeat(TRIAGE_MIN_CHARS / 3);

  expect(isTriageDue([entry('m0', long), entry('m1', long), entry('m2', long)], false)).toBe(true);
  expect(isTriageDue([], true)).toBe(false);
});
