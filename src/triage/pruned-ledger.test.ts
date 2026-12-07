import { expect, test } from 'claude-code/testing';

import { emptyLedger } from './empty-ledger';
import { fingerprint } from './fingerprint';
import { prunedLedger } from './pruned-ledger';

test('prunedLedger forgets messages a compaction removed and keeps the episodes', () => {
  const kept = { role: 'user' as const, text: 'Only touch src/auth.ts.', toolUses: [] };
  const gone = { role: 'assistant' as const, text: 'Let me look.', toolUses: [] };
  const ledger = {
    ...emptyLedger(),
    labels: { [fingerprint(kept)]: 'keep' as const, [fingerprint(gone)]: 'noise' as const },
    seenAt: { [fingerprint(kept)]: 1, [fingerprint(gone)]: 2 },
    triaged: [fingerprint(kept), fingerprint(gone)],
    episodes: { 'ep-1': { title: 'Old lookup', status: 'resolved' as const } },
  };

  expect(prunedLedger(ledger, [kept])).toEqual({
    ...ledger,
    labels: { [fingerprint(kept)]: 'keep' },
    seenAt: { [fingerprint(kept)]: 1 },
    triaged: [fingerprint(kept)],
  });
});
