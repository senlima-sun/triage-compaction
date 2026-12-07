import type { Hook } from 'claude-code';

import { errorMessage } from '../compaction/error-message';
import { currentConfig } from '../config/index';
import { scheduleTriage, TRIAGE_START_SHARE } from '../triage/index';
import { runTriage } from './run-triage';

let compacting = false;

export const onTurnComplete: Hook<'turn.complete'> = async ($, e, next) => {
  const { compactAtPercent } = currentConfig();
  let percent: number | undefined;

  try {
    percent = (await $.session.usage()).context.percent ?? 0;
  } catch (error) {
    $.ui.log(`auto-compact skipped (${errorMessage(error)})`);
  }

  const isDue = percent !== undefined && percent >= compactAtPercent;

  // A session far from compaction never needs labels: most short sessions end before it.
  const isTriaged = percent !== undefined && percent >= compactAtPercent * TRIAGE_START_SHARE;

  // A due compaction labels the pending messages itself, so one attempt and one wait cover both.
  if (e.agentId === undefined && isTriaged && !isDue) scheduleTriage(() => runTriage($, false));

  if (compacting || !isDue) return next(e);

  try {
    compacting = true;
    await $.session.compact();
  } catch (error) {
    $.ui.log(`auto-compact skipped (${errorMessage(error)})`);
  } finally {
    compacting = false;
  }

  return next(e);
};
