import { expect, test } from 'claude-code/testing';

import { emptyLedger } from './empty-ledger';
import { toLedger } from './to-ledger';

test('toLedger reads back a stored ledger, old ones without seenAt too, and starts empty otherwise', () => {
  const stored = { labels: { f1: 'noise' }, episodes: {}, triaged: ['f1'], updatedAt: 9 };

  expect(toLedger(stored)).toEqual({ ...stored, seenAt: {} });
  expect(toLedger(undefined)).toEqual(emptyLedger());
  expect(toLedger({ labels: {}, episodes: {} })).toEqual(emptyLedger());
});
