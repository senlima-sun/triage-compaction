import type { Register } from 'claude-code';

import { onSessionCompact } from '../src/compaction/on-session-compact';
import { configure } from '../src/config/index';
import { onRecallCall } from '../src/recall/on-recall-call';
import { onSessionStart } from '../src/recall/on-session-start';
import { onTurnComplete } from '../src/turn/on-turn-complete';
import { onCommand } from '../src/view/on-command';
import { onMeasure } from '../src/view/on-measure';
import { registerBand } from '../src/view/render-band';
import { registerLines } from '../src/view/render-lines';

export const register: Register = (on, options) => {
  configure(options);

  on('session.compact', onSessionCompact);
  on('session.start', onSessionStart);
  on('tool.call', { tool: 'mcp__triage-compaction__recall' }, onRecallCall);
  on('turn.complete', onTurnComplete);
  on('session.measure', onMeasure);
  on('command.run', { command: 'compaction' }, onCommand);
  registerBand(on);
  registerLines(on);
};
