import { archiveDir, CONDENSED_FILE_PATTERN, STAMPED_ARCHIVES } from '../fold/index';
import { CONDENSED_ID_PATTERN } from '../triage/index';
import { archiveIds } from './archive-ids';
import { clipArchive } from './clip-archive';
import { STAMPED_RECALL_MAX_CHARS } from './constants';
import { findCondensedEntry } from './find-condensed-entry';
import { missingArchive } from './missing-archive';
import { stampedFiles } from './stamped-files';
import type { RecallHook } from './types';

export const onRecallCall: RecallHook = async ($, e) => {
  const requested = typeof e.episode === 'string' ? e.episode.trim() : '';

  const dir = archiveDir({
    configDir: await $.env.get('CLAUDE_CONFIG_DIR'),
    home: await $.env.get('HOME'),
    plugin: $.plugin.name,
    sessionId: await $.session.id(),
  });

  const entries = (await $.fs.exists(dir)) ? await $.fs.list(dir) : [];
  const fileNames = entries.filter((entry) => entry.kind === 'file').map((entry) => entry.name);
  const ids = archiveIds(fileNames);

  const readStamped = (pattern: RegExp) =>
    Promise.all(stampedFiles(fileNames, pattern).map((name) => $.fs.read(`${dir}/${name}`)));

  if (CONDENSED_ID_PATTERN.test(requested)) {
    const entry = findCondensedEntry(await readStamped(CONDENSED_FILE_PATTERN), requested);

    return entry === undefined ? { deny: missingArchive(requested, ids) } : { result: entry };
  }

  if (!ids.includes(requested)) return { deny: missingArchive(requested, ids) };

  const pattern = STAMPED_ARCHIVES[requested];

  if (pattern) {
    return { result: clipArchive(await readStamped(pattern), STAMPED_RECALL_MAX_CHARS, requested) };
  }

  return { result: await $.fs.read(`${dir}/${requested}.md`) };
};
