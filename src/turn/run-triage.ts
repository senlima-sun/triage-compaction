import { atom, update } from 'claude-code';
import type { EngineInterface } from 'claude-code';

import { errorMessage } from '../compaction/error-message';
import { currentConfig } from '../config/index';
import { archiveDir } from '../fold/index';
import { archiveIds } from '../recall/archive-ids';
import {
  addTally,
  clip,
  EMPTY_TALLY,
  foldLineEpisode,
  halves,
  isLedgerKey,
  isTriageDue,
  ledgerKey,
  mergeReply,
  parseReply,
  prunedLedger,
  REPLY_HEAD_CHARS,
  renderPrompt,
  splitBatches,
  staleLedgerKeys,
  tallyLine,
  toLedger,
  TRIAGE_EFFORT,
  TRIAGE_MAX_SPLITS,
  TRIAGE_MAX_TOKENS,
  TRIAGE_SYSTEM_PROMPT,
  TRIAGE_TIMEOUT_MS,
  untriagedEntries,
} from '../triage/index';
import type { Ledger, TriageReply } from '../triage/index';
import { toLedgerView } from '../view/index';
import { jsonBytes } from './json-bytes';
import { labeledReply } from './labeled-reply';

const ledgerView = atom({ plugin: 'triage-compaction', key: 'ledger' } as const, null);

let archiveUnread = false;

const NO_LABELS: TriageReply = { labels: {}, episodes: [] };

/** Labels the main session's untriaged messages; `isUrgent` skips the wait for a full call. */
export async function runTriage($: EngineInterface, isUrgent: boolean): Promise<void> {
  try {
    const sessionId = await $.session.id();
    const key = ledgerKey(sessionId);
    const messages = await $.session.messages();
    let ledger = prunedLedger(toLedger(await $.store.get(key)), messages);
    let tally = EMPTY_TALLY;
    const entries = untriagedEntries(messages, ledger);

    if (!isTriageDue(entries, isUrgent)) return;

    let archived: string[] = [];

    try {
      const dir = archiveDir({
        configDir: await $.env.get('CLAUDE_CONFIG_DIR'),
        home: await $.env.get('HOME'),
        plugin: $.plugin.name,
        sessionId,
      });
      const listed = (await $.fs.exists(dir)) ? await $.fs.list(dir) : [];

      archived = listed.filter((entry) => entry.kind === 'file').map((entry) => entry.name);
    } catch (error) {
      if (!archiveUnread) {
        archiveUnread = true;
        $.ui.log(`triage reserves only fold-line ids (${errorMessage(error)})`, { to: 'debug' });
      }
    }

    const taken = new Set([
      ...messages.map(foldLineEpisode).filter((id) => id !== undefined),
      ...archiveIds(archived),
    ]);
    const seenAt = await $.clock.now();
    let isEvicted = false;

    const evictStale = async (next: Ledger) => {
      const stamps = await Promise.all(
        (await $.store.keys()).filter(isLedgerKey).map(async (stored) => {
          const value = await $.store.get(stored);

          return { key: stored, updatedAt: toLedger(value).updatedAt, bytes: jsonBytes(value) };
        }),
      );
      const own = { key, updatedAt: next.updatedAt, bytes: jsonBytes(next) };

      for (const stale of staleLedgerKeys(own, stamps)) await $.store.delete(stale);
    };

    const save = async (next: Ledger) => {
      if (!isEvicted) {
        isEvicted = true;
        await evictStale(next);
      }

      await $.store.set(key, next);
      await update($, ledgerView, () => toLedgerView(next));
    };

    const queue = splitBatches(entries);
    let splitsLeft = TRIAGE_MAX_SPLITS;

    for (let batch = queue.shift(); batch; batch = queue.shift()) {
      const reply = await $.model.complete({
        model: currentConfig().triageModel,
        system: TRIAGE_SYSTEM_PROMPT,
        prompt: renderPrompt(ledger, batch, await $.clock.now()),
        maxTokens: TRIAGE_MAX_TOKENS,
        effort: TRIAGE_EFFORT,
        timeoutMs: TRIAGE_TIMEOUT_MS,
      });

      const parsed = reply.isAnswered ? labeledReply(parseReply(reply.text), batch) : null;

      if (!parsed) {
        const why = reply.isAnswered ? 'unparseable reply' : reply.reason;

        if (reply.isAnswered) {
          $.ui.log(`triage reply head: ${clip(reply.text, REPLY_HEAD_CHARS)}`, { to: 'debug' });
        }

        // An API error or a timeout may pass; retry next turn.
        if (!reply.isAnswered && reply.reason !== 'empty-reply') {
          const left = batch.length + queue.reduce((sum, rest) => sum + rest.length, 0);

          $.ui.log(`triage left ${left} message(s) unlabeled (${why}); retrying next turn`);
          break;
        }

        // A reply cut short or garbled by a big batch often parses once the batch is smaller.
        if (batch.length > 1 && splitsLeft > 0) {
          splitsLeft -= 1;
          queue.unshift(...halves(batch));
          continue;
        }

        // Asking again would fail the same way every turn: these stay word for word.
        $.ui.log(`triage kept ${batch.length} message(s) as they are (${why})`);
      }

      const merged = mergeReply(
        ledger,
        batch,
        parsed ?? NO_LABELS,
        seenAt,
        await $.clock.now(),
        taken,
      );

      ledger = merged.ledger;
      tally = addTally(tally, merged.tally);
      // Each batch is saved at once, so a compaction that stops waiting still gets it.
      await save(ledger);
    }

    if (tally !== EMPTY_TALLY) $.ui.log(tallyLine(tally), { to: 'debug' });
  } catch (error) {
    $.ui.log(`triage failed (${errorMessage(error)}); retrying next turn`);
  }
}
