import { expect, test } from 'claude-code/testing';

import { splitBatches } from './split-batches';
import type { TriageEntry } from './types';

const entry = (id: string, text: string): TriageEntry => ({
  id,
  fingerprint: id,
  message: { role: 'user', text, toolUses: [] },
});

test('splitBatches keeps order and starts a new batch past the limit', () => {
  const entries = [entry('m0', 'a'.repeat(40)), entry('m1', 'b'.repeat(40)), entry('m2', 'c')];
  const batches = splitBatches(entries, 100);

  expect(batches.map((batch) => batch.map((e) => e.id))).toEqual([['m0'], ['m1', 'm2']]);
});

test('splitBatches gives an oversized entry a batch of its own', () => {
  const batches = splitBatches([entry('m0', 'a'.repeat(500)), entry('m1', 'b')], 100);

  expect(batches.map((batch) => batch.length)).toEqual([1, 1]);
  expect(splitBatches([], 100)).toEqual([]);
});
