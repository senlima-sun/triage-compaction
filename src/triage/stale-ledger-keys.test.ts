import { expect, test } from 'claude-code/testing';

import { LEDGER_MAX_AGE_MS } from './constants';
import { staleLedgerKeys } from './stale-ledger-keys';

const now = LEDGER_MAX_AGE_MS + 100;
const stamp = (key: string, updatedAt: number, bytes = 10) => ({ key, updatedAt, bytes });
const current = stamp('ledger:now', now);
const stamps = [
  stamp('ledger:c', now - 30),
  stamp('ledger:a', now - 10),
  stamp('ledger:b', now - 20),
];

test('staleLedgerKeys keeps recent ledgers of other sessions, however many short ones ran', () => {
  expect(staleLedgerKeys(current, [...stamps, current])).toEqual([]);
});

test('staleLedgerKeys drops ledgers past the age, then the oldest past the count or bytes', () => {
  expect(staleLedgerKeys(current, [...stamps, stamp('ledger:old', 50)])).toEqual(['ledger:old']);
  expect(staleLedgerKeys(current, stamps, 2)).toEqual(['ledger:c', 'ledger:b']);
  expect(staleLedgerKeys(current, stamps, 50, 25)).toEqual(['ledger:c', 'ledger:b']);
});
