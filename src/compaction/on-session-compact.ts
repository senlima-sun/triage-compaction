import { atom, update } from 'claude-code';
import type { Hook, SessionMessage } from 'claude-code';

import { resolveOptions } from '../../vendor/fast-jev/src/compact';
import { currentConfig } from '../config/index';
import { appendArchive, applyTriage, archiveDir, archiveFileName } from '../fold/index';
import { compactSession, settingsApiKey } from '../jev/index';
import {
  decisionLogLines,
  NOTIFY_TIMEOUT_MS,
  percent,
  summarize,
  triageSummary,
} from '../report/index';
import {
  isStateLine,
  ledgerKey,
  scheduleTriage,
  sessionGoal,
  toLedger,
  triageSettled,
} from '../triage/index';
import type { Ledger } from '../triage/index';
import { runTriage } from '../turn/run-triage';
import { MAX_COMPACTIONS } from '../view/index';
import { TRIAGE_WAIT_MS } from './constants';
import { detachResultHandles } from './detach-result-handles';
import { errorMessage } from './error-message';
import { totalReduction } from './total-reduction';
import { withStateLine } from './with-state-line';

const compactions = atom({ plugin: 'triage-compaction', key: 'compactions' } as const, []);

export const onSessionCompact: Hook<'session.compact'> = async ($, e, next) => {
  // A precompute installs nothing, and a verbatim compaction has no summary worth computing ahead.
  if (e.trigger === 'precompute') return { skip: 'triage-compaction compacts when it runs' };

  const configured = currentConfig();
  // Old state lines go first, so the pinned tails of triage and Jev count real rows only.
  const input = e.messages.filter((message) => !isStateLine(message));
  let triaged: readonly SessionMessage[] = input;
  let triageNote = 'triage skipped for a subagent';
  let ledger: Ledger | undefined;
  let heldCalls = new Set<string>();

  if (e.agentId === undefined) {
    try {
      // A /compact can come before the turn gates let triage run: label what is pending now.
      scheduleTriage(() => runTriage($, true));

      const waiting = new AbortController();

      await Promise.race([
        triageSettled(),
        $.clock.sleep(TRIAGE_WAIT_MS, { signal: waiting.signal }).catch(() => undefined),
      ]);

      waiting.abort();

      const sessionId = await $.session.id();
      ledger = toLedger(await $.store.get(ledgerKey(sessionId)));
      const stamp = await $.clock.now();
      const applied = applyTriage(input, ledger, resolveOptions(configured));
      const archives = Object.entries(applied.archives);

      if (archives.length > 0) {
        const dir = archiveDir({
          configDir: await $.env.get('CLAUDE_CONFIG_DIR'),
          home: await $.env.get('HOME'),
          plugin: $.plugin.name,
          sessionId,
        });

        for (const [name, text] of archives) {
          const path = `${dir}/${archiveFileName(name, stamp)}`;
          const existing = (await $.fs.exists(path)) ? await $.fs.read(path) : '';

          await $.fs.write(path, appendArchive(existing, text));
        }
      }

      triaged = applied.messages;
      heldCalls = new Set(applied.heldCalls);
      triageNote = `triage ${triageSummary(applied)}`;
    } catch (error) {
      triageNote = `triage skipped (${errorMessage(error)})`;
    }
  }

  const session = ledger ? sessionGoal(ledger) : '';
  let compacted = triaged;
  let jevNote: string;

  try {
    const apiKey =
      configured.apiKey ||
      (await $.env.get('TYPESAFE_API_KEY')) ||
      settingsApiKey(await $.settings.read());

    const goal = configured.goal || session;
    const config = { ...configured, apiKey, ...(goal && { goal }) };

    const { result, messages } = await compactSession(
      triaged,
      config,
      async (url, init) => {
        const response = await $.http.fetch(url, init);

        return { status: response.status, ok: response.ok, text: response.text };
      },
      heldCalls,
    );

    for (const line of decisionLogLines(result)) $.ui.log(line);

    compacted = messages;
    jevNote = `jev ${summarize(result)}`;
  } catch (error) {
    jevNote = `jev skipped (${errorMessage(error)})`;
  }

  const installed = withStateLine(
    compacted,
    ledger,
    resolveOptions(configured).preserveRecentMessages,
    await $.clock.now(),
  );
  const ratio = totalReduction(e.messages, installed);
  const detail = `${percent(ratio)} reduction; ${triageNote}; ${jevNote}`;
  const isFallback = ratio < configured.minReductionRatio;

  if (e.agentId === undefined) {
    const at = await $.clock.now();
    const after = isFallback ? undefined : installed.length;
    const view = {
      at,
      before: e.messages.length,
      reduction: ratio,
      isFallback,
      triage: triageNote,
      jev: jevNote,
      ...(after === undefined ? {} : { after }),
    };

    await update($, compactions, (list) => [...list, view].slice(-MAX_COMPACTIONS));
  }

  if (!isFallback) {
    const kept = `kept ${installed.length}/${e.messages.length} messages, no summary (${detail})`;

    $.ui.log(kept);
    $.ui.toast(kept, { timeoutMs: NOTIFY_TIMEOUT_MS });

    return { messages: detachResultHandles(installed) };
  }

  const notice = `fallback to built-in summary (below ${percent(configured.minReductionRatio)} minimum: ${detail})`;

  $.ui.log(notice);
  $.ui.toast(notice, { timeoutMs: NOTIFY_TIMEOUT_MS });

  if (!session) return next(e);

  const instructions = [e.instructions, session].filter(Boolean).join('\n\n');

  return next({ ...e, instructions });
};
