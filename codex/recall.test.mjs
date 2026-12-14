import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const home = mkdtempSync(join(tmpdir(), 'recall-'));
const dir = join(home, 'triage-compaction');
const thread = '00000000-0000-0000-0000-000000000001';
const other = '00000000-0000-0000-0000-000000000002';
const body = 'a'.repeat(11990) + '🎉';
mkdirSync(dir);
writeFileSync(
  join(dir, thread + '.json'),
  JSON.stringify({
    messages: [
      { role: 'user', text: 'hello' },
      { role: 'assistant', text: 'ok' },
      { role: 'user', text: body },
    ],
    episodes: [{ id: 'ep-1', start: 1, end: 2 }],
  }),
);
after(() => rmSync(home, { recursive: true, force: true }));

function run(requests, session = thread) {
  const result = spawnSync(
    process.execPath,
    [fileURLToPath(new URL('./recall.mjs', import.meta.url))],
    {
      env: { ...process.env, CODEX_HOME: home, CODEX_THREAD_ID: session },
      input: requests
        .map((request, id) => JSON.stringify({ jsonrpc: '2.0', id, ...request }))
        .join('\n'),
      encoding: 'utf8',
    },
  );
  assert.equal(result.status, 0, result.stderr);
  return result.stdout
    .trim()
    .split('\n')
    .map((line) => JSON.parse(line));
}

function call(args, threadId) {
  return { method: 'tools/call', params: { name: 'recall', arguments: args, _meta: { threadId } } };
}

function read(response) {
  return JSON.parse(response.result.content[0].text);
}

test('MCP discovery and requests', () => {
  const [init, ping, list, unknown, tool] = run([
    { method: 'initialize', params: { protocolVersion: '2025-06-18' } },
    { method: 'notifications/initialized', id: undefined },
    { method: 'ping' },
    { method: 'tools/list' },
    { method: 'other' },
    { method: 'tools/call' },
  ]);
  assert.equal(init.result.protocolVersion, '2025-06-18');
  assert.deepEqual(ping.result, {});
  assert.equal(list.result.tools[0].name, 'recall');
  assert.equal(unknown.error.code, -32601);
  assert.equal(tool.error.code, -32602);
});

test('recalls exact episodes and inclusive ranges', () => {
  const [episode, range, single] = run([
    call({ episode: 'ep-1' }),
    call({ start: 1, end: 2 }),
    call({ start: 2 }),
  ]);
  assert.deepEqual(read(episode), read(range));
  assert.equal(read(episode).text, '[1 user] hello\n[2 assistant] ok\n');
  assert.equal(read(single).text, '[2 assistant] ok\n');
});

test('pages without splitting a Unicode character', () => {
  const [first] = run([call({ start: 3 })]);
  const { text, nextOffset } = read(first);
  assert.equal(nextOffset, 11999);
  const [last] = run([call({ start: 3, offset: nextOffset })]);
  assert.equal(read(last).nextOffset, null);
  assert.equal(text + read(last).text, '[3 user] ' + body + '\n');
});

test('restricts recall to the host thread and rejects invalid arguments', () => {
  const [valid, missing, invalid] = run(
    [call({ start: 1 }, thread), call({ start: 1 }), call({ start: 1 }, '../bad')],
    other,
  );
  assert.equal(read(valid).start, 1);
  assert.ok(missing.result.isError);
  assert.ok(invalid.result.isError);
  assert.ok(run([call({ start: 1 })], '')[0].result.isError);
  const errors = run(
    [
      {},
      { start: 0 },
      { start: 1, offset: 99 },
      { start: 1, end: 4 },
      { episode: 'ep-2' },
      { episode: 'ep-1', end: 1 },
      { threadId: other, start: 1 },
    ].map((args) => call(args)),
  );
  for (const error of errors) assert.ok(error.result.isError);
});
