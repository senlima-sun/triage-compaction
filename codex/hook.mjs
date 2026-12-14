import { createReadStream } from 'node:fs';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { json } from 'node:stream/consumers';
import { archiveOf, contextOf } from './archive.mjs';
import { selectResults } from './jev.mjs';

async function handle({
  session_id: id,
  hook_event_name: event,
  source,
  transcript_path: path,
  agent_id: agent,
}) {
  if (agent || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)) return;
  const directory = join(process.env.CODEX_HOME || join(homedir(), '.codex'), 'triage-compaction');
  const file = join(directory, id + '.json');
  if (event === 'SessionStart' && source === 'compact') {
    const additionalContext = contextOf(JSON.parse(await readFile(file, 'utf8')));
    if (additionalContext)
      console.log(
        JSON.stringify({ hookSpecificOutput: { hookEventName: event, additionalContext } }),
      );
    return;
  }
  if (!path || !['Stop', 'PreCompact'].includes(event)) return;
  const archive = await archiveOf(createReadStream(path));
  if (event === 'PreCompact') {
    try {
      archive.selected = await selectResults(archive, process.env.TYPESAFE_API_KEY);
    } catch {
      console.error('Jev unavailable. Using local archive only.');
    }
  }
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const temporary = file + '.' + process.pid;
  await writeFile(temporary, JSON.stringify(archive), { mode: 0o600, flag: 'wx' });
  await rename(temporary, file);
}

try {
  await handle(await json(process.stdin));
} catch {
  console.error('Triage archive unavailable. Continuing with built-in compaction.');
}
