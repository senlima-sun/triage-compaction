import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { contextOf } from './archive.mjs';
import { selectResults } from './jev.mjs';

const home = mkdtempSync(join(tmpdir(), 'triage-'));
after(() => rmSync(home, { recursive: true, force: true }));
const id = '00000000-0000-0000-0000-000000000001';
const transcript = join(home, 'rollout.jsonl');
const file = join(home, 'triage-compaction', id + '.json');
function run(event, options = {}, args = []) {
  const result = spawnSync(
    process.execPath,
    [...args, fileURLToPath(new URL('./hook.mjs', import.meta.url))],
    {
      input: JSON.stringify({
        session_id: id,
        transcript_path: transcript,
        hook_event_name: event,
        ...options,
      }),
      encoding: 'utf8',
      env: { CODEX_HOME: home, TYPESAFE_API_KEY: args.length ? 'dummy' : '' },
    },
  );
  assert.equal(result.status, 0, result.stderr);
  return result;
}
function eventRecord(type, message) {
  return JSON.stringify({ type: 'event_msg', payload: { type, message } });
}
function item(type, data) {
  return JSON.stringify({ type: 'response_item', payload: { type, call_id: 'a', ...data } });
}
writeFileSync(
  transcript,
  [
    '{',
    '{}',
    eventRecord('user_message', 'first goal'),
    eventRecord('agent_message', 'done'),
    eventRecord('user_message', 'removed'),
    JSON.stringify({ type: 'event_msg', payload: { type: 'thread_rolled_back', num_turns: 1 } }),
    eventRecord('user_message', 'latest focus'),
    item('function_call', { name: 'shell', arguments: 'ls' }),
    item('function_call_output', { output: 'original result' }),
    item('reasoning', { message: 'private' }),
  ].join('\n'),
);

test('Stop records verbatim turns and rollbacks, excluding model reasoning', () => {
  assert.equal(run('Stop').stderr, '');
  const archive = JSON.parse(readFileSync(file));
  assert.equal(statSync(file).mode & 0o777, 0o600);
  assert.deepEqual(
    archive.messages.map((m) => m.text),
    ['first goal', 'done', 'latest focus', 'original result'],
  );
  assert.deepEqual(archive.episodes[1], { id: 'ep-2', title: 'latest focus', start: 3, end: 4 });
});
test('only compaction restores context, missing transcripts fail open', () => {
  assert.equal(run('PreCompact').stderr, '');
  assert.equal(run('SessionStart', { source: 'resume' }).stdout, '');
  assert.equal(run('Stop', { session_id: '../bad' }).stderr, '');
  assert.match(run('Stop', { transcript_path: file + 'missing' }).stderr, /unavailable/);
  assert.equal(contextOf({ episodes: [] }), undefined);
  const { hookSpecificOutput: out } = JSON.parse(run('SessionStart', { source: 'compact' }).stdout);
  assert.equal(out.hookEventName, 'SessionStart');
  assert.match(out.additionalContext, /first goal.*latest focus.*done/);
  assert.doesNotMatch(out.additionalContext, /original result/);
});
test('Jev gets bounded inputs and output lengths only, with score threshold', async () => {
  const archive = JSON.parse(readFileSync(file));
  assert.deepEqual(await selectResults(archive, ''), []);
  assert.deepEqual(await selectResults({ messages: [] }, 'key'), []);
  const request = async (url, options) => {
    assert.equal(url, 'https://api.typesafe.ai/v1/systemone');
    assert.equal(options.headers.authorization, 'Bearer key');
    assert.doesNotMatch(options.body, /original result/);
    assert.equal(JSON.parse(options.body).questions.t4.type, 'noul');
    return Response.json({ answers: { t4: { noul: 0.5 } } });
  };
  assert.deepEqual(await selectResults(archive, 'key', request), [4]);
  assert.deepEqual(await selectResults(archive, 'key', async () => Response.json({})), []);
  await assert.rejects(
    selectResults(archive, 'key', async () => ({ ok: false })),
    /failed/,
  );
});
test('only selected excerpts return, network errors fall back locally', () => {
  const mock = join(home, 'mock.mjs');
  writeFileSync(mock, 'globalThis.fetch=async()=>Response.json({answers:{t4:{noul:1}}})');
  assert.equal(run('PreCompact', {}, ['--import', mock]).stderr, '');
  assert.match(run('SessionStart', { source: 'compact' }).stdout, /original result/);
  writeFileSync(mock, 'globalThis.fetch=async()=>{throw Error()}');
  assert.match(run('PreCompact', {}, ['--import', mock]).stderr, /Jev unavailable/);
  assert.doesNotMatch(run('SessionStart', { source: 'compact' }).stdout, /original result/);
});

test('response items work without events and ignore duplicates and scaffolding', () => {
  const path = join(home, 'items.jsonl');
  const message = (role, text, phase) =>
    item('message', { role, phase, content: [{ type: 'input_text', text }] });
  writeFileSync(
    path,
    [
      message('user', '# AGENTS.md instructions for repo'),
      message('developer', 'hidden'),
      message('user', 'hello'),
      eventRecord('user_message', 'hello'),
      message('assistant', 'wait', 'commentary'),
      item('custom_tool_call', { name: 'test', input: 'command' }),
      item('custom_tool_call_output', { output: [{ type: 'input_text', text: 'ok' }] }),
      message('assistant', 'done', 'final_answer'),
    ].join('\n'),
  );
  assert.equal(run('Stop', { transcript_path: path }).stderr, '');
  assert.deepEqual(
    JSON.parse(readFileSync(file)).messages.map((m) => m.text),
    ['hello', 'ok', 'done'],
  );
});
