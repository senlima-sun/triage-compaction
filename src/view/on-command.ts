import { atom, update } from 'claude-code';
import type { Hook } from 'claude-code';

const isHidden = atom({ plugin: 'triage-compaction', key: 'isHidden' } as const, false);

export const onCommand: Hook<'command.run'> = async ($) => {
  let hidden = false;

  await update($, isHidden, (was) => {
    hidden = !was;

    return hidden;
  });

  return { text: hidden ? 'Context band hidden.' : 'Context band shown.' };
};
