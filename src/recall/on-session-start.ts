import { atom, update } from 'claude-code';
import type { Hook } from 'claude-code';

import { ledgerKey, toLedger } from '../triage/index';
import { COMMAND_NAME, toLedgerView } from '../view/index';
import { RECALL_SPEC } from './constants';

const contextFill = atom({ plugin: 'triage-compaction', key: 'context' } as const, null);
const ledgerView = atom({ plugin: 'triage-compaction', key: 'ledger' } as const, null);

export const onSessionStart: Hook<'session.start'> = async ($, e, next) => {
  await $.tool.register(RECALL_SPEC);
  await $.command.register({
    name: COMMAND_NAME,
    description: 'Show or hide the context and compaction band above the prompt',
  });

  const { context } = await $.session.usage();
  const ledger = toLedger(await $.store.get(ledgerKey(await $.session.id())));

  await update($, contextFill, () => ({
    tokens: context.tokens,
    window: context.window,
    percent: context.percent,
  }));
  await update($, ledgerView, () => toLedgerView(ledger));

  return next(e);
};
