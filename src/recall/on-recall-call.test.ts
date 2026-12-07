import type { On } from 'claude-code';
import { expect, mock, test } from 'claude-code/testing';

const dir = '/Users/me/.claude/plugins/data/triage-compaction/session-1';

const stage = (on: On, files: Record<string, string>) => {
  mock.env(on, { HOME: '/Users/me' });
  on('session.id', () => ({ value: 'session-1' }));
  on('fs.exists', ($, e) => ({ value: e.path === dir && Object.keys(files).length > 0 }));
  on('fs.read', ($, e) => ({ value: files[e.path.slice(dir.length + 1)] ?? '' }));

  on('fs.list', () => ({
    value: Object.entries(files).map(([name, text]) => ({
      name,
      kind: 'file' as const,
      size: text.length,
      mtimeMs: 0,
      isLink: false,
    })),
  }));
};

const recallCall = (episode: string) => ({
  tool: 'mcp__triage-compaction__recall' as const,
  episode,
});

test('recall returns the archived text of a folded episode', async ($, on) => {
  stage(on, { 'ep-1.md': '[assistant]\nRunning the tests.\n', 'noise-1000.md': 'hi\n' });

  const recalled = await $.tool.call(recallCall('ep-1'));

  expect(recalled.result).toBe('[assistant]\nRunning the tests.\n');
});

test('recall joins every noise archive of the session, oldest first', async ($, on) => {
  stage(on, { 'noise-1000.md': 'second\n', 'noise-900.md': 'first\n', 'ep-1.md': 'x\n' });

  const recalled = await $.tool.call(recallCall('noise'));

  expect(recalled.result).toBe('first\n\nsecond\n');
});

test('recall joins every condensed archive of the session, oldest first', async ($, on) => {
  stage(on, {
    'condensed-1000.md': 'second\n',
    'condensed-900.md': 'first\n',
    'noise-1.md': 'x\n',
  });

  const recalled = await $.tool.call(recallCall('condensed'));

  expect(recalled.result).toBe('first\n\nsecond\n');
});

test('recall returns exactly one condensed original by its id', async ($, on) => {
  const wanted =
    '=== c-bbb ===\n[condensed] two (original: recall c-bbb)\n[user]\nsecond\n\nstill second\n';

  stage(on, {
    'condensed-900.md': '=== c-aaa ===\n[condensed] one (original: recall c-aaa)\n[user]\nfirst\n',
    'condensed-1000.md': `${wanted}\n=== c-ccc ===\n[condensed] three (original: recall c-ccc)\n[user]\nthird\n`,
  });

  expect((await $.tool.call(recallCall('c-bbb'))).result).toBe(wanted);
  expect((await $.tool.call(recallCall('c-ddd'))).deny).toBe(
    'No archive "c-ddd" in this session. Recallable here: condensed.',
  );
});

test('recall keeps only the newest noise past the limit and says so', async ($, on) => {
  const older = `${'a'.repeat(150_000)}\n`;
  const newer = `${'b'.repeat(150_000)}\n`;

  stage(on, { 'noise-1.md': older, 'noise-2.md': newer });

  const recalled = await $.tool.call(recallCall('noise'));
  const text = String(recalled.result);
  const omitted = older.length + 1 + newer.length - 200_000;

  expect(text.startsWith(`[${omitted} earlier characters of noise omitted]\n`)).toBe(true);
  expect(text.endsWith(newer)).toBe(true);
  expect(text.length).toBe(200_000 + `[${omitted} earlier characters of noise omitted]\n`.length);
});

test('recall names what can be recalled when the id is unknown', async ($, on) => {
  stage(on, { 'ep-10.md': 'x\n', 'ep-2.md': 'y\n', 'noise-5.md': 'z\n' });

  const recalled = await $.tool.call(recallCall('ep-3'));

  expect(recalled.deny).toBe(
    'No archive "ep-3" in this session. Recallable here: ep-2, ep-10, noise.',
  );
});

test('recall says nothing is archived yet in a fresh session', async ($, on) => {
  stage(on, {});

  const recalled = await $.tool.call(recallCall('noise'));

  expect(recalled.deny).toBe(
    'No archive "noise" in this session. Nothing has been archived in this session yet.',
  );
});
