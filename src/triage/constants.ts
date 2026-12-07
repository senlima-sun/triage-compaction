import type { ModelEffort } from 'claude-code';

import type { TriageTally } from './types';

export const LEDGER_KEY_PREFIX = 'ledger:';

export const MAX_LEDGERS = 50;

export const LEDGER_MAX_AGE_MS = 14 * 24 * 60 * 60 * 1000;

/** The host refuses a store over 4 MiB of JSON; the rest is headroom for the other keys. */
export const LEDGER_MAX_BYTES = 3 * 1024 * 1024;

/** Triage starts at this share of `compactAtPercent`: short sessions never reach compaction. */
export const TRIAGE_START_SHARE = 1 / 3;

/** A chat turn is two labelable messages, so one call covers at least two of them. */
export const TRIAGE_MIN_MESSAGES = 4;

export const TRIAGE_MIN_CHARS = 12_000;

export const TRIAGE_EFFORT: ModelEffort = 'medium';

/** How many times a batch whose reply did not parse is halved and asked again. */
export const TRIAGE_MAX_SPLITS = 3;

export const REPLY_HEAD_CHARS = 200;

export const BATCH_MAX_CHARS = 60_000;

export const MESSAGE_TEXT_MAX_CHARS = 4_000;

export const TOOL_INPUT_VALUE_MAX_CHARS = 120;

export const TOOL_RESULT_HEAD_CHARS = 300;

export const TRIAGE_MAX_TOKENS = 8_000;

export const TRIAGE_TIMEOUT_MS = 120_000;

export const NEW_EPISODE_PREFIX = 'ep:new:';

export const EPISODE_LABEL_PREFIX = 'ep:';

export const EMPTY_TALLY: TriageTally = { noise: 0, keep: 0, episode: 0, resolved: 0 };

export const FOLD_LINE_PATTERN = /^\[(ep-\d+) resolved(?: [^\]]*)?\] /;

export const STATE_LINE_PATTERN =
  /^\[session state(?: \d{2}-\d{2} \d{2}:\d{2})?\] (?:Goal: |Focus now \(since \d{2}-\d{2} \d{2}:\d{2}\): |Focus now: )/;

export const CONDENSED_LINE_PATTERN = /^\[condensed(?: \d{2}-\d{2} \d{2}:\d{2})?\] /;

export const CONDENSED_ID_PATTERN = /^c-[0-9a-z]+$/;

export const IMAGE_PLACEHOLDER_PATTERN = /\[Image #\d+\]/;
