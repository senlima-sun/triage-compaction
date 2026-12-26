import { expect, test } from 'claude-code/testing';

import { compactionNotice } from './compaction-notice';

const outcome = {
  before: 412,
  after: 96,
  reduction: 0.82,
  minReduction: 0.25,
  isFallback: false,
  isSubagent: false,
  skipped: [],
};

test('compactionNotice says what changed in plain words and leaves zero counts out', () => {
  const { headline, text } = compactionNotice({
    ...outcome,
    applied: { folded: 6, condensed: 1, droppedNoise: 0 },
    tools: { callsDropped: 120, resultsDropped: 45 },
  });

  expect(headline).toBe('Compacted: 82% smaller, 412 → 96 messages.');
  expect(text).toBe(
    'Compacted: 82% smaller, 412 → 96 messages. Folded 6 finished episodes, condensed 1 long message, removed 120 old tool calls, shortened 45 tool results.',
  );
});

test('compactionNotice says why the built-in summary runs and which step was skipped', () => {
  const { text } = compactionNotice({
    ...outcome,
    reduction: -0.02,
    isFallback: true,
    isSubagent: true,
    skipped: ['tool cleanup did not run: no key'],
  });

  expect(text).toBe(
    'Subagent compacted with the built-in summary: trimming alone frees only 0%, below the 25% minimum. Tool cleanup did not run: no key.',
  );
});
