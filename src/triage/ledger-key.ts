import { LEDGER_KEY_PREFIX } from './constants';

export const ledgerKey = (sessionId: string): string => `${LEDGER_KEY_PREFIX}${sessionId}`;

export const isLedgerKey = (key: string): boolean => key.startsWith(LEDGER_KEY_PREFIX);
