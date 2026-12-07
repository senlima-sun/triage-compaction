import { atom, update } from 'claude-code';
import type { Hook } from 'claude-code';

const contextFill = atom({ plugin: 'triage-compaction', key: 'context' } as const, null);

export const onMeasure: Hook<'session.measure'> = async ($, e, next) => {
  if (e.changed.includes('context')) {
    const { tokens, window, percent } = e.context;

    await update($, contextFill, () => ({ tokens, window, percent }));
  }

  return next(e);
};
